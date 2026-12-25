import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

import {
  createReport,
  listMyReports,
} from "../controllers/jobReport.controller.js";

const router = Router();

router.use((req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "private, no-store",
  );

  next();
});

router.use(authenticate);
router.use(authorize("DEVELOPER"));

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  keyGenerator: (req) => req.user.id,

  message: {
    message: "Too many report submissions. Please try again later.",
  },
});

router.post(
  "/",
  reportLimiter,
  createReport,
);

router.get(
  "/me",
  listMyReports,
);

export default router;
