import { logger, safeErrorDetails } from "../config/logger.js";
import { z } from "zod";

import {
  updateAccountStatus,
} from "../services/adminAccountStatus.service.js";

import {
  revokeUserSessions,
} from "../realtime/socket.js";

const paramsSchema = z.strictObject({
  id: z.string().uuid(),
});

const bodySchema = z.strictObject({
  isActive: z.boolean(),
  reason: z.string().trim().min(5).max(500),
});

export async function changeAccountStatus(req, res, next) {
  const params = paramsSchema.safeParse(req.params);
  const body = bodySchema.safeParse(req.body);

  if (!params.success || !body.success) {
    return res.status(400).json({
      message: "Invalid account status request.",
    });
  }

  try {
    const result = await updateAccountStatus({
      actorId: req.user.id,
      targetUserId: params.data.id,
      isActive: body.data.isActive,
      reason: body.data.reason,
    });

    try {
      revokeUserSessions(result.user.id);
    } catch {
      logger.error({ event: "admin.socket_revocation.failed" }, "Unable to disconnect account socket sessions");
    }

    return res.status(200).json({
      success: true,
      message: result.user.isActive
        ? "Account reactivated successfully."
        : "Account suspended successfully.",
      user: result.user,
      auditLog: result.auditLog,
    });
  } catch (error) {
    if ([400, 403, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    next(error);
  }
}
