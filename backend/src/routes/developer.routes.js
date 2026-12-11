import express from "express";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/developer.controller.js";

import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticate, authorize("DEVELOPER"));

router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

export default router;
