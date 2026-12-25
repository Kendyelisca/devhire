import { z } from "zod";

import {
  submitJobReport,
  getMyJobReports,
} from "../services/jobReport.service.js";

const reportSchema = z.strictObject({
  jobId: z.string().uuid(),

  category: z.enum([
    "SCAM",
    "SPAM",
    "DISCRIMINATION",
    "MISLEADING_INFORMATION",
    "INAPPROPRIATE_CONTENT",
    "OTHER",
  ]),

  description: z.string()
    .trim()
    .min(10)
    .max(2000),
});

const paginationSchema = z.strictObject({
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

export async function createReport(req, res, next) {
  const parsed = reportSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Provide a valid category and a description between 10 and 2000 characters.",
    });
  }

  try {
    const report = await submitJobReport({
      reporterId: req.user.id,
      ...parsed.data,
    });

    return res.status(201).json({
      success: true,
      message: "Your report has been submitted for review.",
      report,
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

export async function listMyReports(req, res, next) {
  const parsed = paginationSchema.safeParse(
    req.query,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid pagination parameters.",
    });
  }

  try {
    const result = await getMyJobReports({
      reporterId: req.user.id,
      ...parsed.data,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
