import { z } from "zod";

import {
  verifyEmailToken,
  issueEmailVerification,
} from "../services/emailVerification.service.js";

const verificationSchema = z.strictObject({
  token: z.string()
    .length(64)
    .regex(/^[a-f0-9]{64}$/),
});

export async function verifyEmail(req, res, next) {
  res.set("Cache-Control", "private, no-store");

  const parsed = verificationSchema.safeParse(
    req.body,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message:
        "This verification link is invalid or has expired.",
    });
  }

  try {
    const result = await verifyEmailToken(
      parsed.data.token,
    );

    return res.status(200).json({
      success: true,
      message: "Your email has been verified successfully.",
      emailVerifiedAt: result.emailVerifiedAt,
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({
        message:
          "This verification link is invalid or has expired.",
      });
    }

    next(error);
  }
}

export async function resendVerificationEmail(
  req,
  res,
  next,
) {
  res.set("Cache-Control", "private, no-store");

  try {
    const result = await issueEmailVerification(
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message:
        "If your account requires verification and is eligible, a verification email will be generated.",
    });
  } catch (error) {
    if (error.status === 503) {
      return res.status(503).json({
        message:
          "Email delivery is temporarily unavailable. Please try again later.",
      });
    }

    next(error);
  }
}
