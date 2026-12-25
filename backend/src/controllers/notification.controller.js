import { z } from "zod";
import { emitToUser } from "../realtime/socket.js";
import * as notificationService from "../services/notification.service.js";

const idSchema = z.string().uuid();

const querySchema = z
  .object({
    page: z
      .string()
      .regex(/^[1-9]\d{0,3}$/)
      .transform(Number)
      .default(1),

    limit: z
      .string()
      .regex(/^[1-9]\d?$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(50))
      .default(20),

    unreadOnly: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .default(false),
  })
  .strict();

const handleError = (error, res, next) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      message: "Validation failed.",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  next(error);
};

export const getNotifications = async (req, res, next) => {
  try {
    const filters = querySchema.parse(req.query);

    const result = await notificationService.getNotifications(
      req.user.id,
      filters,
    );

    res.json(result);
  } catch (error) {
    handleError(error, res, next);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const result = await notificationService.getUnreadCount(
      req.user.id,
    );

    res.json(result);
  } catch (error) {
    handleError(error, res, next);
  }
};

export const markNotificationAsRead = async (
  req,
  res,
  next,
) => {
  try {
    const notificationId = idSchema.parse(req.params.id);

    const result =
      await notificationService.markNotificationAsRead(
        req.user.id,
        notificationId,
      );

    emitToUser(
      req.user.id,
      "notification:changed",
      {
        reason: "READ",
        notificationId,
      },
    );

    res.json({
      message: "Notification marked as read.",
      ...result,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const markAllNotificationsAsRead = async (
  req,
  res,
  next,
) => {
  try {
    const result =
      await notificationService.markAllNotificationsAsRead(
        req.user.id,
      );

    if (result.updatedCount > 0) {
      emitToUser(
        req.user.id,
        "notification:changed",
        {
          reason: "READ_ALL",
        },
      );
    }

    res.json({
      message: "All notifications marked as read.",
      ...result,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};
