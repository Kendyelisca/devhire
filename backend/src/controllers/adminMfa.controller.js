import { z } from "zod";

import {
  verifyAdminMfaChallenge,
} from "../services/adminMfa.service.js";

import { generateToken } from "../utils/jwt.js";

const verificationSchema = z.object({
  challengeToken: z
    .string()
    .regex(/^[A-Za-z0-9_-]{43}$/),

  method: z
    .enum(["totp", "recovery"])
    .default("totp"),

  code: z
    .string()
    .trim()
    .min(6)
    .max(80),
}).strict();

export async function verifyAdminMfa(req, res, next) {
  res.set("Cache-Control", "private, no-store");

  const validation = verificationSchema.safeParse(
    req.body,
  );

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid verification request.",
    });
  }

  try {
    const result = await verifyAdminMfaChallenge(
      validation.data,
    );

    const accessToken = generateToken(
      result.user,
      { mfaVerified: true },
    );

    const {
      sessionVersion,
      ...publicUser
    } = result.user;

    return res.json({
      user: {
        ...publicUser,
        mfaEnabled: true,
      },
      accessToken,
      tokenType: "Bearer",
      expiresIn: 3600,
      mfaVerified: true,
      enrolled: result.enrolled,
      ...(result.recoveryCodes
        ? { recoveryCodes: result.recoveryCodes }
        : {}),
    });
  } catch (error) {
    if ([400, 401, 403, 429].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    next(error);
  }
}
