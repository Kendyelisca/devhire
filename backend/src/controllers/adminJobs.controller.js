import { emitToUser } from "../realtime/socket.js";
import { z } from "zod";

import {
  getAdminJobs,
  getAdminJobById,
  moderateJob,
} from "../services/adminJobs.service.js";

const querySchema = z.strictObject({
  search: z.string()
    .trim()
    .max(120)
    .optional(),

  status: z.enum([
    "DRAFT",
    "PUBLISHED",
    "CLOSED",
    "ARCHIVED",
  ]).optional(),

  moderationStatus: z.enum([
    "ALLOWED",
    "BLOCKED",
  ]).optional(),

  employerStatus: z.enum([
    "active",
    "suspended",
  ]).optional(),

  page: z.coerce.number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(50)
    .default(20),
});

const paramsSchema = z.strictObject({
  id: z.string().uuid(),
});

const moderationSchema = z.strictObject({
  moderationStatus: z.enum([
    "ALLOWED",
    "BLOCKED",
  ]),

  reason: z.string()
    .trim()
    .min(5)
    .max(500),
});

export async function listJobs(req, res, next) {
  const parsed = querySchema.safeParse(
    req.query,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid job search parameters.",
    });
  }

  try {
    const result = await getAdminJobs(
      parsed.data,
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getJobDetails(
  req,
  res,
  next,
) {
  const parsed = paramsSchema.safeParse(
    req.params,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid job ID.",
    });
  }

  try {
    const job = await getAdminJobById(
      parsed.data.id,
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    next(error);
  }
}

export async function changeJobModeration(
  req,
  res,
  next,
) {
  const params = paramsSchema.safeParse(
    req.params,
  );

  const body = moderationSchema.safeParse(
    req.body,
  );

  if (!params.success || !body.success) {
    return res.status(400).json({
      message: "Invalid job moderation request.",
    });
  }

  try {
    const result = await moderateJob({
      actorId: req.user.id,
      jobId: params.data.id,
      ...body.data,
    });
    if (result.notification?.recipientId) {
      emitToUser(
        result.notification.recipientId,
        "notification:changed",
        {
          type: result.notification.type || "SYSTEM",
        },
      );
    }

    return res.status(200).json({
      success: true,

      message:
        body.data.moderationStatus === "BLOCKED"
          ? "Job posting blocked successfully."
          : "Job posting restored successfully.",

      job: result.job,
      auditLog: result.auditLog,
    });
  } catch (error) {
    if (
      [400, 403, 404, 409].includes(
        error.status,
      )
    ) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    next(error);
  }
}
