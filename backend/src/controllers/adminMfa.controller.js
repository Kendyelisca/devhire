import { z } from "zod";

import {
  verifyAdminMfaChallenge,
} from "../services/adminMfa.service.js";

import {
  createAuthSession,
} from "../services/session.service.js";

import {
  sendSessionResponse,
} from "../utils/sessionResponse.js";

const verificationSchema = z.object({
  challengeToken: z.string().regex(
    /^[A-Za-z0-9_-]{43}$/,
  ),
  method: z.enum([
    "totp",
    "recovery",
  ]).default("totp"),
  code: z.string().trim().min(6).max(80),
}).strict();

export async function verifyAdminMfa(
  req,
  res,
  next,
) {
  res.set("Cache-Control", "private, no-store");

  const parsed = verificationSchema.safeParse(
    req.body,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid verification request.",
    });
  }

  try {
    const verification =
      await verifyAdminMfaChallenge(
        parsed.data,
      );

    const result = await createAuthSession(
      verification.user,
      {
        mfaVerified: true,
      },
    );

    return sendSessionResponse(res, result, {
      publicUser: verification.user,
      enrolled: verification.enrolled,
      recoveryCodes: verification.recoveryCodes,
    });
  } catch (error) {
    const status = error.statusCode || error.status;

    if ([400, 401, 403, 429].includes(status)) {
      return res.status(status).json({
        message: error.message,
      });
    }

    return next(error);
  }
}
