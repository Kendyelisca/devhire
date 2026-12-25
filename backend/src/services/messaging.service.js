import { prisma } from "../config/prisma.js";
import { createNotification } from "./notification.service.js";
import { emitToUsers, emitToUser } from "../realtime/socket.js";

const createError = (message, status) =>
  Object.assign(new Error(message), { status });

const participantFilter = (userId) => ({
  OR: [
    { userId },
    {
      job: {
        employer: { userId },
      },
    },
  ],
});

const conversationFilter = (userId) => ({
  application: participantFilter(userId),
});

const applicationSelect = {
  id: true,
  status: true,
  userId: true,
  user: {
    select: {
      id: true,
      name: true,
    },
  },
  job: {
    select: {
      id: true,
      title: true,
      employer: {
        select: {
          userId: true,
          companyName: true,
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
};

const conversationSelect = {
  id: true,
  applicationId: true,
  createdAt: true,
  updatedAt: true,
  application: {
    select: applicationSelect,
  },
};

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  clientMessageId: true,
  body: true,
  readAt: true,
  createdAt: true,
  sender: {
    select: {
      id: true,
      name: true,
    },
  },
};

function serializeConversation(conversation, userId) {
  const application = conversation.application;

  const isDeveloper = application.userId === userId;

  const participant = isDeveloper
    ? {
        id: application.job.employer.userId,
        name: application.job.employer.user.name,
        companyName: application.job.employer.companyName,
        role: "EMPLOYER",
      }
    : {
        id: application.user.id,
        name: application.user.name,
        role: "DEVELOPER",
      };

  return {
    id: conversation.id,
    applicationId: conversation.applicationId,
    applicationStatus: application.status,
    job: {
      id: application.job.id,
      title: application.job.title,
      companyName: application.job.employer.companyName,
    },
    participant,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}

async function requireConversation(db, userId, conversationId) {
  const conversation = await db.conversation.findFirst({
    where: {
      id: conversationId,
      ...conversationFilter(userId),
    },
    select: conversationSelect,
  });

  if (!conversation) {
    throw createError("Conversation not found.", 404);
  }

  return conversation;
}

function buildPagination(page, limit, total) {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

export async function createConversation(
  userId,
  applicationId,
) {
  return prisma.$transaction(async (tx) => {
    const application = await tx.application.findFirst({
      where: {
        id: applicationId,
        ...participantFilter(userId),
      },
      select: { id: true },
    });

    if (!application) {
      throw createError("Application not found.", 404);
    }

    const conversation = await tx.conversation.upsert({
      where: { applicationId },
      update: {},
      create: { applicationId },
      select: conversationSelect,
    });

    return {
      conversation: serializeConversation(
        conversation,
        userId,
      ),
    };
  });
}

export async function getConversations(
  userId,
  { page = 1, limit = 20 } = {},
) {
  const where = conversationFilter(userId);

  return prisma.$transaction(
    async (tx) => {
      const conversations = await tx.conversation.findMany({
        where,
        select: {
          ...conversationSelect,
          messages: {
            orderBy: [
              { createdAt: "desc" },
              { id: "desc" },
            ],
            take: 1,
            select: messageSelect,
          },
          _count: {
            select: {
              messages: {
                where: {
                  senderId: { not: userId },
                  readAt: null,
                },
              },
            },
          },
        },
        orderBy: [
          { updatedAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      });

      const total = await tx.conversation.count({ where });

      return {
        conversations: conversations.map((conversation) => ({
          ...serializeConversation(conversation, userId),
          lastMessage: conversation.messages[0] ?? null,
          unreadCount: conversation._count.messages,
        })),
        pagination: buildPagination(page, limit, total),
      };
    },
    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function getConversation(
  userId,
  conversationId,
) {
  const conversation = await requireConversation(
    prisma,
    userId,
    conversationId,
  );

  return {
    conversation: serializeConversation(
      conversation,
      userId,
    ),
  };
}

export async function getMessages(
  userId,
  conversationId,
  { page = 1, limit = 30 } = {},
) {
  return prisma.$transaction(
    async (tx) => {
      await requireConversation(
        tx,
        userId,
        conversationId,
      );

      const where = { conversationId };

      const messages = await tx.message.findMany({
        where,
        select: messageSelect,
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      });

      const total = await tx.message.count({ where });

      return {
        messages: messages.reverse(),
        pagination: buildPagination(page, limit, total),
      };
    },
    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function sendMessage(
  userId,
  conversationId,
  { body, clientMessageId },
) {
  const uniqueKey = {
    conversationId_senderId_clientMessageId: {
      conversationId,
      senderId: userId,
      clientMessageId,
    },
  };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const conversation = await requireConversation(
        tx,
        userId,
        conversationId,
      );

      const existing = await tx.message.findUnique({
        where: uniqueKey,
        select: messageSelect,
      });

      if (existing) {
        if (existing.body !== body) {
          throw createError(
            "Message ID already used with different content.",
            409,
          );
        }

        return {
          message: existing,
          replayed: true,
        };
      }

      const application = conversation.application;

      const recipientId =
        application.userId === userId
          ? application.job.employer.userId
          : application.userId;

      const message = await tx.message.create({
        data: {
          conversationId,
          senderId: userId,
          clientMessageId,
          body,
        },
        select: messageSelect,
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      await createNotification(tx, {
        recipientId,
        applicationId: application.id,
        type: "NEW_MESSAGE",
        title: "New message received",
        body: `You have a new message regarding ${application.job.title}.`,
      });

      return {
        message,
        replayed: false,
        recipientId,
      };
    });

    // Broadcast only after the database transaction commits.
    if (!result.replayed) {
      emitToUsers(
        [userId, result.recipientId],
        "message:created",
        {
          conversationId,
          message: result.message,
        },
      );

      emitToUser(
        result.recipientId,
        "notification:changed",
        {
          type: "NEW_MESSAGE",
        },
      );
    }

    return {
      message: result.message,
      replayed: result.replayed,
    };
  } catch (error) {
    if (error.code !== "P2002") {
      throw error;
    }

    await requireConversation(
      prisma,
      userId,
      conversationId,
    );

    const existing = await prisma.message.findUnique({
      where: uniqueKey,
      select: messageSelect,
    });

    if (!existing) throw error;

    if (existing.body !== body) {
      throw createError(
        "Message ID already used with different content.",
        409,
      );
    }

    return {
      message: existing,
      replayed: true,
    };
  }
}

export async function getUnreadMessageCount(userId) {
  const unreadCount = await prisma.message.count({
    where: {
      senderId: { not: userId },
      readAt: null,
      conversation: conversationFilter(userId),
    },
  });

  return { unreadCount };
}

export async function markConversationAsRead(
  userId,
  conversationId,
) {
  const committed = await prisma.$transaction(async (tx) => {
    const conversation = await requireConversation(
      tx,
      userId,
      conversationId,
    );

    const application = conversation.application;

    const participantId =
      application.userId === userId
        ? application.job.employer.userId
        : application.userId;

    const readAt = new Date();

    const messages = await tx.message.updateManyAndReturn({
      where: {
        conversationId,
        senderId: {
          not: userId,
        },
        readAt: null,
      },

      data: {
        readAt,
      },

      select: {
        id: true,
        readAt: true,
      },
    });

    return {
      participantId,
      messages,
    };
  });

  if (committed.messages.length > 0) {
    // Keep socket payloads bounded for large conversations.
    const batchSize = 100;

    for (
      let index = 0;
      index < committed.messages.length;
      index += batchSize
    ) {
      emitToUsers(
        [userId, committed.participantId],
        "message:read",
        {
          conversationId,
          readerId: userId,
          messages: committed.messages.slice(
            index,
            index + batchSize,
          ),
        },
      );
    }
  }

  return {
    success: true,
    updatedCount: committed.messages.length,
  };
}
