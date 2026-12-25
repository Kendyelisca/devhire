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
