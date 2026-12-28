import { LEGAL_CONFIG } from "../config/legal.js";
import { logger, safeErrorDetails } from "../config/logger.js";
import { z } from "zod";

import {
  createAdminMfaChallenge,
} from "../services/adminMfa.service.js";

import {
  issueEmailVerification,
} from "../services/emailVerification.service.js";

import {
  registerDeveloper as createDeveloper,
  registerEmployer as createEmployer,
  loginUser,
} from "../services/auth.service.js";

import {
  createAuthSession,
} from "../services/session.service.js";

import {
  sendSessionResponse,
} from "../utils/sessionResponse.js";

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .max(72)
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes.",
  );

const legalAcceptanceSchema = z.object({
  termsVersion: z.literal(LEGAL_CONFIG.termsVersion),
  privacyVersion: z.literal(LEGAL_CONFIG.privacyVersion),
  communityVersion: z.literal(LEGAL_CONFIG.communityVersion),
  recruitmentVersion: z.literal(LEGAL_CONFIG.recruitmentVersion),
  language: z.enum(LEGAL_CONFIG.languages),
  termsAccepted: z.literal(true),
  privacyAcknowledged: z.literal(true),
  adultConfirmed: z.literal(true),
}).strict();

const commonSchema = z.object({
  legalAcceptance: legalAcceptanceSchema,
  name: z.string().trim().min(2).max(80),
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

const developerSchema = commonSchema;

const employerSchema = commonSchema.extend({
  companyName: z.string().trim().min(2).max(120),
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

const validate = (schema, body, res) => {
  const result = schema.safeParse(body);

  if (!result.success) {
    res.status(400).json({
      message: "Validation failed.",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return null;
  }

  return result.data;
};

const sendAuthResponse = async (
  res,
  user,
  status = 200,
) => {
  const result = await createAuthSession(user);

  return sendSessionResponse(res, result, {
    status,
    publicUser: user,
  });
};

function scheduleEmailVerification(userId) {
  void issueEmailVerification(userId).catch(() => {
    logger.error({ event: "auth.verification_email.failed" }, "Unable to initiate registration email verification");
  });
}

export const registerDeveloper = async (req, res, next) => {
  const data = validate(developerSchema, req.body, res);
  if (!data) return;

  try {
    const user = await createDeveloper(data);

    scheduleEmailVerification(user.id);

    return await sendAuthResponse(res, user, 201);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    return next(error);
  }
};

export const registerEmployer = async (req, res, next) => {
  const data = validate(employerSchema, req.body, res);
  if (!data) return;

  try {
    const user = await createEmployer(data);

    scheduleEmailVerification(user.id);

    return await sendAuthResponse(res, user, 201);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    return next(error);
  }
};

export const login = async (req, res, next) => {
  const data = validate(loginSchema, req.body, res);
  if (!data) return;

  try {
    const user = await loginUser(data);

    if (user.role === "ADMIN") {
      const challenge = await createAdminMfaChallenge(
        user,
      );

      res.set("Cache-Control", "private, no-store");

      return res.json(challenge);
    }

    return await sendAuthResponse(res, user);
  } catch (error) {
    if (error.status === 401) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    return next(error);
  }
};

export const getCurrentUser = (req, res) => {
  return res.json({
    user: req.user,
    authenticated: true,
    sessionId: req.auth.sessionId,
    sessionExpiresAt: req.auth.expiresAt,
  });
};
