import { logger, safeErrorDetails } from "../config/logger.js";
import { z } from "zod";

import {
  resetUserPassword,
} from "../services/passwordReset.service.js";

import {
  revokeUserSessions,
} from "../realtime/socket.js";

const resetPasswordSchema = z.strictObject({
  token: z.string()
    .length(64)
    .regex(/^[a-f0-9]{64}$/),

  password: z.string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72)
    .refine(
      (password) =>
        Buffer.byteLength(password, "utf8") <= 72,
      "Password must not exceed 72 bytes.",
    ),
});

export async function resetPassword(req, res, next) {
  res.set("Cache-Control", "private, no-store");

  const parsed = resetPasswordSchema.safeParse(
    req.body,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid password reset request.",
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  try {
    const result = await resetUserPassword(
      parsed.data,
    );

    // The password change has already committed.
    try {
      revokeUserSessions(result.userId);
    } catch {
      logger.error({ event: "auth.socket_revocation.failed" }, "Real-time session revocation failed");
    }

    return res.status(200).json({
      success: true,
      message:
        "Your password has been reset successfully. Please sign in with your new password.",
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({
        message: error.message,
      });
    }

    next(error);
  }
}
