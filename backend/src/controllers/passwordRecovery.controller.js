import { logger, safeErrorDetails } from "../config/logger.js";
import { z } from "zod";

import {
  requestPasswordReset,
} from "../services/passwordRecovery.service.js";

const forgotPasswordSchema = z.strictObject({
  email: z.string()
    .trim()
    .max(254)
    .email()
    .transform((value) => value.toLowerCase()),
});

export async function forgotPassword(req, res) {
  res.set("Cache-Control", "private, no-store");

  const parsed = forgotPasswordSchema.safeParse(
    req.body,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Please provide a valid email address.",
    });
  }

  try {
    await requestPasswordReset(parsed.data.email);
  } catch {
    // Keep the public response independent of account existence.
    logger.error({ event: "auth.password_recovery.failed" }, "Password recovery request failed");
  }

  return res.status(200).json({
    success: true,
    message:
      "If an eligible account exists with this email address, you will receive password reset instructions.",
  });
}
