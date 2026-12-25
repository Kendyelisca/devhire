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

router.post("/register", registerDeveloper);
router.post("/register/employer", registerEmployer);
router.post("/login", login);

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
