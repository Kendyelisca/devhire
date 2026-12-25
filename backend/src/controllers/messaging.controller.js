import { z } from "zod";
import * as messagingService from "../services/messaging.service.js";

const idSchema = z.string().uuid();

const createConversationSchema = z.object({
  applicationId: idSchema,
}).strict();

const sendMessageSchema = z.object({
  clientMessageId: idSchema,
  body: z.string().trim().min(1).max(5000),
}).strict();

function paginationSchema(defaultLimit) {
  return z.object({
    page: z.string()
      .regex(/^[1-9]\d{0,3}$/)
      .transform(Number)
      .default(1),

    limit: z.string()
      .regex(/^[1-9]\d?$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(50))
      .default(defaultLimit),
  }).strict();
}

const conversationQuerySchema = paginationSchema(20);
const messageQuerySchema = paginationSchema(30);

function handleError(error, res, next) {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      message: "Validation failed.",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  return next(error);
}

export async function createConversation(req, res, next) {
  try {
    const { applicationId } =
      createConversationSchema.parse(req.body);

    const result = await messagingService.createConversation(
      req.user.id,
      applicationId,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getConversations(req, res, next) {
  try {
    const query = conversationQuerySchema.parse(req.query);

    const result = await messagingService.getConversations(
      req.user.id,
      query,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getConversation(req, res, next) {
  try {
    const conversationId = idSchema.parse(req.params.id);

    const result = await messagingService.getConversation(
      req.user.id,
      conversationId,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getMessages(req, res, next) {
  try {
    const conversationId = idSchema.parse(req.params.id);
    const query = messageQuerySchema.parse(req.query);

    const result = await messagingService.getMessages(
      req.user.id,
      conversationId,
      query,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const conversationId = idSchema.parse(req.params.id);
    const payload = sendMessageSchema.parse(req.body);

    const result = await messagingService.sendMessage(
      req.user.id,
      conversationId,
      payload,
    );

    return res.status(result.replayed ? 200 : 201).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function getUnreadMessageCount(req, res, next) {
  try {
    const result = await messagingService.getUnreadMessageCount(
      req.user.id,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}

export async function markConversationAsRead(req, res, next) {
  try {
    const conversationId = idSchema.parse(req.params.id);

    const result = await messagingService.markConversationAsRead(
      req.user.id,
      conversationId,
    );

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res, next);
  }
}
