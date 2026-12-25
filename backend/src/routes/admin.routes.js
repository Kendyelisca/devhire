import {
  listApplications,
  getApplicationDetails,
} from "../controllers/adminApplications.controller.js";

import {
  listAuditLogs,
  getAuditLogDetails,
} from "../controllers/adminAuditLogs.controller.js";

import {
  listReports,
  getReportDetails,
  changeReportStatus,
} from "../controllers/adminReports.controller.js";

import {
  listJobs,
  getJobDetails,
  changeJobModeration,
} from "../controllers/adminJobs.controller.js";
import {
  listEmployers,
  getEmployerDetails,
} from "../controllers/adminEmployers.controller.js";
import {
  changeAccountStatus,
} from "../controllers/adminAccountStatus.controller.js";
import {
  listUsers,
  getUserDetails,
} from "../controllers/adminUsers.controller.js";
import { getStatistics } from "../controllers/admin.controller.js";
import express from "express";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get("/me", (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

router.get("/statistics", getStatistics);

router.get("/users", listUsers);
router.get("/users/:id", getUserDetails);

router.patch(
  "/users/:id/status",
  changeAccountStatus,
);

router.get("/employers", listEmployers);

router.get(
  "/employers/:id",
  getEmployerDetails,
);

router.get("/jobs", listJobs);

router.get("/jobs/:id", getJobDetails);

router.patch(
  "/jobs/:id/moderation",
  changeJobModeration,
);

router.get("/reports", listReports);

router.get("/reports/:id", getReportDetails);

router.patch(
  "/reports/:id/status",
  changeReportStatus,
);

router.get("/audit-logs", listAuditLogs);

router.get("/audit-logs/:id", getAuditLogDetails);

router.get("/applications", listApplications);

router.get("/applications/:id", getApplicationDetails);

export default router;
