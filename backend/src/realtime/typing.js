import { prisma } from "../config/prisma.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TYPING_TIMEOUT = 5000;
const MIN_EVENT_INTERVAL = 500;

export function registerTypingHandlers(
  socket,
  emitToUser,
) {
  const userId = socket.data.userId;

  if (
    !["DEVELOPER", "EMPLOYER"].includes(
      socket.data.role,
    )
  ) {
    return;
  }

  let activeTyping = null;
  let timer = null;
  let lastEventAt = 0;
  let revision = 0;

  function stopTyping() {
    clearTimeout(timer);

    if (!activeTyping) return;

    const {
      conversationId,
      recipientId,
    } = activeTyping;

    activeTyping = null;

    emitToUser(
      recipientId,
      "typing:stop",
      {
        conversationId,
        userId,
      },
    );
  }

  socket.on("typing:start", async (payload) => {
    const conversationId = payload?.conversationId;

    if (
      !socket.connected ||
      Date.now() >= socket.data.expiresAt ||
      typeof conversationId !== "string" ||
      !UUID_PATTERN.test(conversationId)
    ) {
      return;
    }

    const now = Date.now();

    if (now - lastEventAt < MIN_EVENT_INTERVAL) {
      return;
    }

    lastEventAt = now;

    const requestRevision = ++revision;

    try {
      const conversation =
        await prisma.conversation.findFirst({
          where: {
            id: conversationId,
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

      if (
        !conversation ||
        !socket.connected ||
        Date.now() >= socket.data.expiresAt ||
        revision !== requestRevision
      ) {
        return;
      }

      const application = conversation.application;

      const recipientId =
        application.userId === userId
          ? application.job.employer.userId
          : application.userId;

      if (
        activeTyping &&
        activeTyping.conversationId !== conversationId
      ) {
        stopTyping();
      }

      activeTyping = {
        conversationId,
        recipientId,
      };

      emitToUser(
        recipientId,
        "typing:start",
        {
          conversationId,
          userId,
        },
      );

      clearTimeout(timer);

      timer = setTimeout(() => {
        revision += 1;
        stopTyping();
      }, TYPING_TIMEOUT);

      timer.unref?.();
    } catch {
      // Typing events are temporary and non-critical.
    }
  });

  socket.on("typing:stop", (payload) => {
    if (
      typeof payload?.conversationId !== "string" ||
      !UUID_PATTERN.test(payload.conversationId)
    ) {
      return;
    }

    revision += 1;

    if (
      activeTyping?.conversationId ===
      payload.conversationId
    ) {
      stopTyping();
    }
  });

  socket.on("disconnect", () => {
    revision += 1;
    stopTyping();
  });
}
