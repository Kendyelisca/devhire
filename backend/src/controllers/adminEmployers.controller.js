import { z } from "zod";

import {
  getAdminEmployers,
  getAdminEmployerById,
} from "../services/adminEmployers.service.js";

const querySchema = z.strictObject({
  search: z.string()
    .trim()
    .max(120)
    .optional(),

  status: z.enum([
    "active",
    "suspended",
  ]).optional(),

  verification: z.enum([
    "verified",
    "unverified",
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

export async function listEmployers(
  req,
  res,
  next,
) {
  const parsed = querySchema.safeParse(
    req.query,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid employer search parameters.",
    });
  }

  try {
    const result = await getAdminEmployers(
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

export async function getEmployerDetails(
  req,
  res,
  next,
) {
  const parsed = paramsSchema.safeParse(
    req.params,
  );

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid employer ID.",
    });
  }

  try {
    const employer =
      await getAdminEmployerById(
        parsed.data.id,
      );

    if (!employer) {
      return res.status(404).json({
        message: "Employer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      employer,
    });
  } catch (error) {
    next(error);
  }
}
