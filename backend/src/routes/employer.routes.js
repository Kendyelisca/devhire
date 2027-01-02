import { withCVDownload } from "../middleware/download.middleware.js";
import express from "express";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/employer.controller.js";

import {
  createJob,
  getMyJobs,
  getEmployerJobById,
  updateJob,
  deleteJob,
  updateJobStatus,
} from "../controllers/job.controller.js";

import {
  getEmployerApplications,
  updateApplicationStatus,
  downloadApplicationCV,
} from "../controllers/application.controller.js";

import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticate, authorize("EMPLOYER"));

// Employer profile
router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

// Job management
router.post("/jobs", createJob);
router.get("/jobs", getMyJobs);
router.get("/jobs/:id", getEmployerJobById);
router.patch("/jobs/:id", updateJob);
router.patch("/jobs/:id/status", updateJobStatus);
router.delete("/jobs/:id", deleteJob);

// Recruitment management
router.get("/applications", getEmployerApplications);

router.patch("/applications/:id/status", updateApplicationStatus);

router.get(
  "/applications/:id/cv",
  withCVDownload(downloadApplicationCV),
);

export default router;
