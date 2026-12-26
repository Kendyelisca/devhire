import { logger, safeErrorDetails } from "../config/logger.js";
import { prisma } from "../config/prisma.js";

const OFFLINE_GRACE_MS = 5000;

const activeConnections = new Map();
const offlineTimers = new Map();
const pendingWrites = new Map();

let presenceListener = null;

export function setPresenceListener(listener) {
  presenceListener = listener;
}

export function isUserOnline(userId) {
  return Boolean(
    activeConnections.get(userId)?.size ||
    offlineTimers.has(userId),
  );
}

function notifyPresenceChanged(userId) {
  if (!presenceListener) return;

  Promise.resolve()
    .then(() => presenceListener(userId))
    .catch((error) => {
      logger.error({ event: "presence.notification.failed", error: safeErrorDetails(error) }, "Presence notification failed");
    });
}

function persistLastSeen(userId, lastSeenAt) {
  const previous =
    pendingWrites.get(userId) || Promise.resolve();

  const pending = previous
    .catch(() => {})
    .then(() =>
      prisma.user.updateMany({
        where: {
          id: userId,
          OR: [
            { lastSeenAt: null },
            { lastSeenAt: { lt: lastSeenAt } },
          ],
        },
        data: { lastSeenAt },
      }),
    )
    .catch((error) => {
      logger.error({ event: "presence.last_seen.failed", error: safeErrorDetails(error) }, "Last seen update failed");
    });

  pendingWrites.set(userId, pending);

  void pending.finally(() => {
    if (pendingWrites.get(userId) === pending) {
      pendingWrites.delete(userId);
    }
  });

  return pending;
}

export function registerPresenceConnection(socket) {
  const userId = socket.data.userId;

  if (!userId || !socket.connected) return;

  const wasOnline = isUserOnline(userId);

  const pendingOffline = offlineTimers.get(userId);

  if (pendingOffline) {
    clearTimeout(pendingOffline);
    offlineTimers.delete(userId);
  }

  let connections = activeConnections.get(userId);

  if (!connections) {
    connections = new Set();
    activeConnections.set(userId, connections);
  }

  if (connections.has(socket.id)) return;

  connections.add(socket.id);

  socket.once("disconnect", () => {
    const current = activeConnections.get(userId);

    if (!current) return;

    current.delete(socket.id);

    if (current.size > 0) return;

    activeConnections.delete(userId);

    const lastSeenAt = new Date();

    const timer = setTimeout(async () => {
      if (offlineTimers.get(userId) !== timer) {
        return;
      }

      offlineTimers.delete(userId);

      if (activeConnections.get(userId)?.size) {
        return;
      }

      await persistLastSeen(userId, lastSeenAt);

      notifyPresenceChanged(userId);
    }, OFFLINE_GRACE_MS);

    offlineTimers.set(userId, timer);

    timer.unref?.();
  });

  if (!wasOnline) {
    notifyPresenceChanged(userId);
  }
}

export async function getPresenceSnapshot(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },

    select: {
      isActive: true,
      showOnlineStatus: true,
      lastSeenAt: true,
    },
  });

  if (!user?.isActive || !user.showOnlineStatus) {
    return {
      status: "hidden",
      lastSeenAt: null,
    };
  }

  const online = isUserOnline(userId);

  return {
    status: online ? "online" : "offline",
    lastSeenAt: online ? null : user.lastSeenAt,
  };
}
