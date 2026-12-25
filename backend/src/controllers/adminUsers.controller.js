import { z } from "zod";

import {
  getAdminUsers,
  getAdminUserById,
} from "../services/adminUsers.service.js";

const querySchema = z.strictObject({
  search: z.string().trim().max(120).optional(),

  role: z.enum([
    "DEVELOPER",
    "EMPLOYER",
    "ADMIN",
  ]).optional(),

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

export async function listUsers(req, res, next) {
  const parsed = querySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid user search parameters.",
    });
  }

  try {
    const result = await getAdminUsers(parsed.data);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserDetails(req, res, next) {
  const parsed = paramsSchema.safeParse(req.params);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid user identifier.",
    });
  }

  try {
    const user = await getAdminUserById(
      parsed.data.id,
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
}
