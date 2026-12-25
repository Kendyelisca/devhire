import { Server } from "socket.io";
import { registerTypingHandlers } from "./typing.js";
import { registerPresenceConnection } from "./presence.js";

import {
  initializePresenceEvents,
  registerPresenceHandlers,
} from "./presence.handlers.js";

import { prisma } from "../config/prisma.js";
import {
  verifyToken,
  hasValidSessionVersion,
} from "../utils/jwt.js";

let io = null;

const allowedRoles = new Set([
  "DEVELOPER",
  "EMPLOYER",
  "ADMIN",
]);

function getAllowedOrigins() {
  const configured = process.env.CLIENT_ORIGINS
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configured?.length) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "CLIENT_ORIGINS must be configured in production.",
    );
  }

  return [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];
}

function userRoom(userId) {
  return `user:${userId}`;
}

function authenticationError() {
  const error = new Error(
    "Invalid or expired authentication.",
  );

  error.data = {
    code: "UNAUTHORIZED",
  };

  return error;
}

export function initializeSocketServer(httpServer) {
  if (io) {
    throw new Error(
      "Socket.IO server already initialized.",
    );
  }

  const allowedOrigins = getAllowedOrigins();

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: false,
    },

    allowRequest: (request, callback) => {
      const origin = request.headers.origin;

      callback(
        null,
        !origin || allowedOrigins.includes(origin),
      );
    },

    maxHttpBufferSize: 16 * 1024,

    pingInterval: 25000,
    pingTimeout: 20000,

    connectTimeout: 10000,

    serveClient: false,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (
        typeof token !== "string" ||
        !token ||
        token.length > 4096
      ) {
        return next(authenticationError());
      }

      const payload = verifyToken(token);

      if (
        !payload ||
        typeof payload === "string" ||
        typeof payload.sub !== "string" ||
        !Number.isFinite(payload.exp) ||
        payload.exp * 1000 <= Date.now()
      ) {
        return next(authenticationError());
      }

      const user = await prisma.user.findUnique({
        where: {
          id: payload.sub,
        },
        select: {
          id: true,
          role: true,
          isActive: true,
          sessionVersion: true,
        },
      });

      if (
        !user ||
        !user.isActive ||
        !allowedRoles.has(user.role) ||
        !hasValidSessionVersion(
          payload,
          user.sessionVersion,
        )
      ) {
        return next(authenticationError());
      }

      socket.data.userId = user.id;
      socket.data.role = user.role;
      socket.data.sessionVersion = user.sessionVersion;
      socket.data.expiresAt = payload.exp * 1000;

      next();
    } catch {
      next(authenticationError());
    }
  });

  initializePresenceEvents(emitToUser);

  io.on("connection", async (socket) => {
    const {
      userId,
      role,
      expiresAt,
    } = socket.data;

    const remainingTime = expiresAt - Date.now();

    if (remainingTime <= 0) {
      socket.disconnect(true);
      return;
    }

    const expiryTimer = setTimeout(() => {
      socket.emit("auth:expired", {
        code: "TOKEN_EXPIRED",
      });

      socket.disconnect(true);
    }, Math.min(remainingTime, 2147483647));

    expiryTimer.unref?.();

    socket.on("disconnect", () => {
      clearTimeout(expiryTimer);
    });

    try {
      await socket.join(userRoom(userId));

      if (!socket.connected) return;

      // Recheck after joining to cover concurrent password resets.
      const currentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          isActive: true,
          role: true,
          sessionVersion: true,
        },
      });

      if (!socket.connected) return;

      if (
        !currentUser ||
        !currentUser.isActive ||
        currentUser.role !== role ||
        currentUser.sessionVersion !==
          socket.data.sessionVersion ||
        expiresAt <= Date.now()
      ) {
        socket.emit("auth:expired", {
          code: "SESSION_REVOKED",
        });

        socket.disconnect(true);
        return;
      }

      registerPresenceHandlers(socket);
      registerPresenceConnection(socket);
      registerTypingHandlers(socket, emitToUser);

      socket.emit("realtime:ready", {
        userId,
        role,
        connectedAt: new Date().toISOString(),
      });
    } catch {
      socket.disconnect(true);
    }
  });

  console.log("DevHire real-time server initialized.");

  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io || !userId) {
    return false;
  }

  try {
    io.to(userRoom(userId)).emit(event, payload);

    return true;
  } catch (error) {
    console.error(
      "Real-time event delivery failed:",
      error.message,
    );

    return false;
  }
}

export function emitToUsers(userIds, event, payload) {
  const uniqueIds = [
    ...new Set(userIds.filter(Boolean)),
  ];

  for (const userId of uniqueIds) {
    emitToUser(userId, event, payload);
  }
}

export function disconnectUser(userId) {
  if (!io || !userId) return;

  io.in(userRoom(userId)).disconnectSockets(true);
}

export function revokeUserSessions(userId) {
  if (!io || !userId) return;

  const room = userRoom(userId);

  io.to(room).emit("auth:expired", {
    code: "SESSION_REVOKED",
  });

  io.in(room).disconnectSockets(true);
}
