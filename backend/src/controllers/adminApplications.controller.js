import { z } from "zod";

import {
  getAdminApplications,
  getAdminApplicationById,
} from "../services/adminApplications.service.js";

const querySchema = z.strictObject({
  search: z.string()
    .trim()
    .max(120)
    .optional(),

  status: z.enum([
    "SUBMITTED",
    "REVIEWING",
    "SHORTLISTED",
    "INTERVIEW",
    "HIRED",
    "REJECTED",
    "WITHDRAWN",
  ]).optional(),

  jobId: z.string().uuid().optional(),

  employerId: z.string().uuid().optional(),

  developerId: z.string().uuid().optional(),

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

export async function listApplications(req, res, next) {
  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid application search parameters.",
    });
  }

  try {
    const result = await getAdminApplications(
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

export async function getApplicationDetails(req, res, next) {
  const parsed = paramsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid application ID.",
    });
  }

  try {
    const application = await getAdminApplicationById(
      parsed.data.id,
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
}
