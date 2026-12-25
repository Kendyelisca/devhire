import {
  refreshSession,
  logoutSession,
} from "../controllers/session.controller.js";

import {
  protectAgainstCsrf,
} from "../middleware/csrf.middleware.js";

import { rateLimit } from "express-rate-limit";
import { verifyAdminMfa } from "../controllers/adminMfa.controller.js";
import { loginLimiter, registrationLimiter } from "../middleware/security.middleware.js";
import {
  resetPassword,
} from "../controllers/passwordReset.controller.js";
import {
  forgotPassword,
} from "../controllers/passwordRecovery.controller.js";

import {
  forgotPasswordLimiter,
  resetPasswordLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
} from "../middleware/authRateLimit.middleware.js";
import {
  verifyEmail,
  resendVerificationEmail,
} from "../controllers/emailVerification.controller.js";
import {
  getPresencePreference,
  updatePresencePreference,
} from "../controllers/presence.controller.js";
import express from "express";

import {
  registerDeveloper,
  registerEmployer,
  login,
  getCurrentUser,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();

const sessionRefreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(req, res) {
    return res.status(429).json({
      message: "Too many session refresh requests.",
    });
  },
});

router.post(
  "/refresh",
  protectAgainstCsrf,
  sessionRefreshLimiter,
  refreshSession,
);

router.post(
  "/logout",
  protectAgainstCsrf,
  logoutSession,
);


const mfaVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many verification requests. Try again later.",
  },
});

router.post(
  "/mfa/verify",
  mfaVerificationLimiter,
  verifyAdminMfa,
);

router.post("/register", registrationLimiter, registerDeveloper);
router.post("/register/employer", registrationLimiter, registerEmployer);
router.post("/login", loginLimiter, login);

router.post(
  "/verify-email",
  verifyEmailLimiter,
  verifyEmail,
);

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotPassword,
);

router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPassword,
);

router.post(
  "/resend-verification",
  resendVerificationLimiter,
  authenticate,
  resendVerificationEmail,
);

router.get("/me", authenticate, getCurrentUser);

router.get(
  "/presence",
  authenticate,
  getPresencePreference,
);

router.patch(
  "/presence",
  authenticate,
  updatePresencePreference,
);

export default router;
