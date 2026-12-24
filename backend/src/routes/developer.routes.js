import express from "express";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/developer.controller.js";

import {
  getDeveloperApplications,
  withdrawApplication,
} from "../controllers/application.controller.js";

import {
  getMySavedJobs,
  saveMyJob,
  removeMySavedJob,
} from "../controllers/savedJob.controller.js";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticate, authorize("DEVELOPER"));

// Developer profile
router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

// Application management
router.get("/applications", getDeveloperApplications);
router.patch("/applications/:id/withdraw", withdrawApplication);

// Saved jobs
router.get("/saved-jobs", getMySavedJobs);
router.post("/saved-jobs/:jobId", saveMyJob);
router.delete("/saved-jobs/:jobId", removeMySavedJob);

export default router;
