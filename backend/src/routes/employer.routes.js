import express from "express";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/employer.controller.js";

import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticate, authorize("EMPLOYER"));

router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

export default router;
