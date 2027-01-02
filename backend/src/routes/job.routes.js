import express from "express";

import { getJobs, getJobById } from "../controllers/job.controller.js";

import { submitApplication } from "../controllers/application.controller.js";

import { authenticate, authorize } from "../middleware/auth.middleware.js";

import { withCVUpload } from "../middleware/upload.middleware.js";

const router = express.Router();

// Public job listings
router.get("/", getJobs);
router.get("/:id", getJobById);

// Developer applications
router.post(
  "/:id/applications",
  authenticate,
  authorize("DEVELOPER"),
  withCVUpload(submitApplication),
);

export default router;
