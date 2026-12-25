import { prisma } from "../config/prisma.js";

const createError = (message, status) =>
  Object.assign(new Error(message), { status });

const notificationSelect = {
  id: true,
  applicationId: true,
  type: true,
  title: true,
  body: true,
  readAt: true,
  createdAt: true,
};

export const createNotification = async (
  db,
  {
    recipientId,
    applicationId = null,
    type,
    title,
    body,
  },
) => {
  return db.notification.create({
    data: {
      recipientId,
      applicationId,
      type,
      title,
      body,
    },
    select: notificationSelect,
  });
};

export const getNotifications = async (
  userId,
  {
    page = 1,
    limit = 20,
    unreadOnly = false,
  } = {},
) => {
  const where = {
    recipientId: userId,
    ...(unreadOnly ? { readAt: null } : {}),
  };

  const [notifications, total, unreadCount] =
    await prisma.$transaction(
      [
        prisma.notification.findMany({
          where,
          select: notificationSelect,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),

        prisma.notification.count({
          where,
        }),

        prisma.notification.count({
          where: {
            recipientId: userId,
            readAt: null,
          },
        }),
      ],
      {
        isolationLevel: "RepeatableRead",
      },
    );

  const totalPages = Math.ceil(total / limit);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export const getUnreadCount = async (userId) => {
  const unreadCount = await prisma.notification.count({
    where: {
      recipientId: userId,
      readAt: null,
    },
  });

  return { unreadCount };
};

export const markNotificationAsRead = async (
  userId,
  notificationId,
) => {
  return prisma.$transaction(async (tx) => {
    await tx.notification.updateMany({
      where: {
        id: notificationId,
        recipientId: userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    const notification = await tx.notification.findFirst({
      where: {
        id: notificationId,
        recipientId: userId,
      },
      select: notificationSelect,
    });

    if (!notification) {
      throw createError("Notification not found.", 404);
    }

    return {
      success: true,
      notification,
    };
  });
};

export const markAllNotificationsAsRead = async (
  userId,
) => {
  const result = await prisma.notification.updateMany({
    where: {
      recipientId: userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return {
    success: true,
    updatedCount: result.count,
  };
};
