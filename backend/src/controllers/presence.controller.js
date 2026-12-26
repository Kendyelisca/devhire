import { logger, safeErrorDetails } from "../config/logger.js";
import { z } from "zod";
import { prisma } from "../config/prisma.js";

import {
  broadcastPresencePreference,
} from "../realtime/presence.handlers.js";

const preferenceSchema = z.object({
  showOnlineStatus: z.boolean(),
}).strict();

const allowedRoles = new Set([
  "DEVELOPER",
  "EMPLOYER",
]);

function preventCaching(res) {
  res.set("Cache-Control", "private, no-store");
}

export async function getPresencePreference(
  req,
  res,
  next,
) {
  preventCaching(res);

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        isActive: true,
        role: true,
        showOnlineStatus: true,
      },
    });

    if (
      !user?.isActive ||
      !allowedRoles.has(user.role)
    ) {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    return res.json({
      showOnlineStatus: user.showOnlineStatus,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePresencePreference(
  req,
  res,
  next,
) {
  preventCaching(res);

  const parsed = preferenceSchema.safeParse(
    req.body,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "A valid visibility preference is required.",
    });
  }

  const { showOnlineStatus } = parsed.data;
  const userId = req.user.id;

  try {
    const updated = await prisma.user.updateMany({
      where: {
        id: userId,
        isActive: true,
        role: {
          in: ["DEVELOPER", "EMPLOYER"],
        },
        showOnlineStatus: {
          not: showOnlineStatus,
        },
      },

      data: {
        showOnlineStatus,
      },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        isActive: true,
        role: true,
        showOnlineStatus: true,
      },
    });

    if (
      !user?.isActive ||
      !allowedRoles.has(user.role)
    ) {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    if (updated.count > 0) {
      try {
        await broadcastPresencePreference(userId);
      } catch (error) {
        logger.error({ event: "presence.preference_broadcast.failed", error: safeErrorDetails(error) }, "Presence preference broadcast failed");
      }
    }

    return res.json({
      success: true,
      showOnlineStatus: user.showOnlineStatus,
    });
  } catch (error) {
    next(error);
  }
}
