import { rateLimit } from "express-rate-limit";

const commonOptions = {
  standardHeaders: "draft-7",
  legacyHeaders: false,

  handler: (_req, res) => {
    res.set("Cache-Control", "private, no-store");

    return res.status(429).json({
      message:
        "Too many requests. Please try again later.",
    });
  },
};

export const forgotPasswordLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

export const verifyEmailLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 30,
});

export const resendVerificationLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 15,
});

export const resetPasswordLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});
