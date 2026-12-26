import { logger, safeErrorDetails } from "../config/logger.js";
import { prisma } from "../config/prisma.js";

import {
  getPresenceSnapshot,
  setPresenceListener,
} from "./presence.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_REQUEST_IDS = 50;
const REQUEST_INTERVAL_MS = 1000;

const ALLOWED_ROLES = new Set([
  "DEVELOPER",
  "EMPLOYER",
]);

async function getAuthorizedParticipants(userId) {
  const conversations =
    await prisma.conversation.findMany({
      where: {
        application: {
          OR: [
            { userId },
            {
              job: {
                employer: { userId },
              },
            },
          ],
        },
      },

      select: {
        application: {
          select: {
            userId: true,
            job: {
              select: {
                employer: {
                  select: {
                    userId: true,
                  },
                },
              },
            },
          },
        },
      },
    });

  return new Set(
    conversations.map(({ application }) =>
      application.userId === userId
        ? application.job.employer.userId
        : application.userId,
    ),
  );
}

let presenceEmitter = null;

const broadcastQueues = new Map();

function queuePresenceBroadcast(userId, preferenceChanged) {
  const previous =
    broadcastQueues.get(userId) || Promise.resolve();

  const pending = previous
    .catch(() => {})
    .then(async () => {
      if (!presenceEmitter) return;

      const recipients =
        await getAuthorizedParticipants(userId);

      if (!recipients.size) return;

      const presence =
        await getPresenceSnapshot(userId);

      if (
        presence.status === "hidden" &&
        !preferenceChanged
      ) {
        return;
      }

      for (const recipientId of recipients) {
        presenceEmitter(
          recipientId,
          "presence:changed",
          {
            userId,
            ...presence,
          },
        );
      }
    });

  broadcastQueues.set(userId, pending);

  const cleanup = () => {
    if (broadcastQueues.get(userId) === pending) {
      broadcastQueues.delete(userId);
    }
  };

  pending.then(cleanup, cleanup);

  return pending;
}

export function broadcastPresencePreference(userId) {
  return queuePresenceBroadcast(userId, true);
}

export function initializePresenceEvents(emitToUser) {
  presenceEmitter = emitToUser;

  setPresenceListener((userId) =>
    queuePresenceBroadcast(userId, false),
  );
}

export function registerPresenceHandlers(socket) {
  const { userId, role, expiresAt } = socket.data;

  if (!ALLOWED_ROLES.has(role)) return;

  let lastRequestAt = 0;
  let requestInProgress = false;

  socket.on(
    "presence:request",
    async (payload, acknowledge) => {
      if (typeof acknowledge !== "function") return;

      if (
        !socket.connected ||
        Date.now() >= expiresAt
      ) {
        acknowledge({
          success: false,
          code: "UNAUTHORIZED",
        });

        return;
      }

      const requestedIds = payload?.userIds;

      if (
        !Array.isArray(requestedIds) ||
        requestedIds.length > MAX_REQUEST_IDS ||
        requestedIds.some(
          (id) =>
            typeof id !== "string" ||
            !UUID_PATTERN.test(id),
        )
      ) {
        acknowledge({
          success: false,
          code: "INVALID_REQUEST",
        });

        return;
      }

      const now = Date.now();

      if (
        requestInProgress ||
        now - lastRequestAt < REQUEST_INTERVAL_MS
      ) {
        acknowledge({
          success: false,
          code: "RATE_LIMITED",
        });

        return;
      }

      lastRequestAt = now;
      requestInProgress = true;

      try {
        const authorized =
          await getAuthorizedParticipants(userId);

        const ids = [...new Set(requestedIds)]
          .filter((id) => authorized.has(id));

        const participants = await Promise.all(
          ids.map(async (id) => ({
            userId: id,
            ...(await getPresenceSnapshot(id)),
          })),
        );

        if (
          !socket.connected ||
          Date.now() >= expiresAt
        ) {
          return;
        }

        acknowledge({
          success: true,
          participants,
        });
      } catch (error) {
        logger.error({ event: "presence.request.failed", error: safeErrorDetails(error) }, "Presence request failed");

        acknowledge({
          success: false,
          code: "PRESENCE_UNAVAILABLE",
        });
      } finally {
        requestInProgress = false;
      }
    },
  );
}
