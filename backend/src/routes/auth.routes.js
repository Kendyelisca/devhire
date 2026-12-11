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

export default router;
