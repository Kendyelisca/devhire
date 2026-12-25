import { z } from "zod";

import {
  getAdminAuditLogs,
  getAdminAuditLogById,
} from "../services/adminAuditLogs.service.js";

const querySchema = z.strictObject({
  search: z.string()
    .trim()
    .max(120)
    .optional(),

  action: z.enum([
    "USER_SUSPENDED",
    "USER_REACTIVATED",
    "JOB_BLOCKED",
    "JOB_RESTORED",
    "REPORT_INVESTIGATING",
    "REPORT_RESOLVED",
    "REPORT_DISMISSED",
  ]).optional(),

  targetType: z.enum([
    "USER",
    "JOB",
    "JOB_REPORT",
  ]).optional(),

  actorId: z.string().uuid().optional(),

  targetId: z.string().uuid().optional(),

  from: z.iso.datetime({
    offset: true,
  }).optional(),

  to: z.iso.datetime({
    offset: true,
  }).optional(),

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
}).refine(
  ({ from, to }) =>
    !from ||
    !to ||
    new Date(from).getTime() < new Date(to).getTime(),
  {
    message: "Invalid audit date range.",
  },
);

const paramsSchema = z.strictObject({
  id: z.string().uuid(),
});

export async function listAuditLogs(req, res, next) {
  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid audit log search parameters.",
    });
  }

  try {
    const result = await getAdminAuditLogs(parsed.data);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAuditLogDetails(req, res, next) {
  const parsed = paramsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid audit log ID.",
    });
  }

  try {
    const log = await getAdminAuditLogById(
      parsed.data.id,
    );

    if (!log) {
      return res.status(404).json({
        message: "Audit log not found.",
      });
    }

    return res.status(200).json({
      success: true,
      log,
    });
  } catch (error) {
    next(error);
  }
}
