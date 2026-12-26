import { logger, safeErrorDetails } from "../config/logger.js";
import cookieParser from "cookie-parser";
import { readAccessCookie } from "../utils/authCookies.js";
import { authenticateSessionToken } from "../services/sessionAuthentication.service.js";
import { getActiveAuthSession } from "../services/session.service.js";

import {
  securityConfig,
  isAllowedOrigin,
} from "../config/security.js";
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
]);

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

  const allowedOrigins = securityConfig.allowedOrigins;

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },

    allowRequest: (request, callback) => {
      const origin = request.headers.origin;

      callback(
        null,
        isAllowedOrigin(origin),
      );
    },

    maxHttpBufferSize: 16 * 1024,

    pingInterval: 25000,
    pingTimeout: 20000,

    connectTimeout: 10000,

    serveClient: false,
  });

  io.engine.use(cookieParser());

  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;

      if (!securityConfig.allowedOrigins.includes(origin)) {
        return next(authenticationError());
      }

      const accessToken = readAccessCookie(
        socket.request,
      );

      if (!accessToken) {
        return next(authenticationError());
      }

      const authentication =
        await authenticateSessionToken(accessToken);

      const { user } = authentication;

      if (!allowedRoles.has(user.role)) {
        return next(authenticationError());
      }

      socket.data.userId = user.id;
      socket.data.role = user.role;
      socket.data.sessionId = authentication.sessionId;
      socket.data.sessionVersion =
        authentication.sessionVersion;

      socket.data.expiresAt =
        authentication.accessExpiresAt.getTime();

      return next();
    } catch {
      return next(authenticationError());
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
      await socket.join(`session:${socket.data.sessionId}`);

      if (!socket.connected) return;

      // Recheck after joining to cover concurrent password resets.
      const currentSession =
        await getActiveAuthSession(
          socket.data.sessionId,
          userId,
        );

      const currentUser = currentSession?.user;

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
        sessionId: socket.data.sessionId,
        connectedAt: new Date().toISOString(),
      });
    } catch {
      socket.disconnect(true);
    }
  });

  logger.info({ event: "socket.server.initialized" }, "DevHire real-time server initialized");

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
    logger.error({ event: "socket.delivery.failed", error: safeErrorDetails(error) }, "Real-time event delivery failed");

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


export function revokeSocketSession(sessionId) {
  if (!io || !sessionId) return;

  const room = `session:${sessionId}`;

  io.to(room).emit("auth:expired", {
    code: "SESSION_REVOKED",
  });

  io.in(room).disconnectSockets(true);
}