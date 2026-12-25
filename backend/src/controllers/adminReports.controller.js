import { emitToUser } from "../realtime/socket.js";
import { z } from "zod";

import {
  getAdminReports,
  getAdminReportById,
  updateReportStatus,
} from "../services/adminReports.service.js";

const categorySchema = z.enum([
  "SCAM",
  "SPAM",
  "DISCRIMINATION",
  "MISLEADING_INFORMATION",
  "INAPPROPRIATE_CONTENT",
  "OTHER",
]);

const querySchema = z.strictObject({
  search: z.string().trim().max(120).optional(),

  status: z.enum([
    "PENDING",
    "INVESTIGATING",
    "RESOLVED",
    "DISMISSED",
  ]).optional(),

  category: categorySchema.optional(),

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

const decisionSchema = z.strictObject({
  status: z.enum([
    "INVESTIGATING",
    "RESOLVED",
    "DISMISSED",
  ]),

  reason: z.string()
    .trim()
    .min(5)
    .max(500),
});

export async function listReports(req, res, next) {
  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid report filters.",
    });
  }

  try {
    const result = await getAdminReports(parsed.data);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getReportDetails(req, res, next) {
  const parsed = paramsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid report ID.",
    });
  }

  try {
    const report = await getAdminReportById(
      parsed.data.id,
    );

    if (!report) {
      return res.status(404).json({
        message: "Report not found.",
      });
    }

    return res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    next(error);
  }
}

export async function changeReportStatus(req, res, next) {
  const params = paramsSchema.safeParse(req.params);
  const body = decisionSchema.safeParse(req.body);

  if (!params.success || !body.success) {
    return res.status(400).json({
      message: "Provide a valid investigation status and reason.",
    });
  }

  try {
    const result = await updateReportStatus({
      actorId: req.user.id,
      reportId: params.data.id,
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
      message: "Investigation status updated successfully.",
      report: result.report,
      auditLog: result.auditLog,
    });
  } catch (error) {
    if ([400, 403, 404, 409].includes(error.status)) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    next(error);
  }
}
