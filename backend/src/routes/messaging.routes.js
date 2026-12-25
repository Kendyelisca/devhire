import express from "express";

import {
  authenticate,
  authorize,
} from "../middleware/auth.middleware.js";

import {
  createConversation,
  getConversations,
  getConversation,
  getMessages,
  sendMessage,
  getUnreadMessageCount,
  markConversationAsRead,
} from "../controllers/messaging.controller.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("DEVELOPER", "EMPLOYER"));

router.use((req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

router.post("/", createConversation);
router.get("/", getConversations);

router.get("/unread-count", getUnreadMessageCount);

router.get("/:id", getConversation);

router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);

router.patch("/:id/read", markConversationAsRead);

export default router;
