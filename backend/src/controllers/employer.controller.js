import { z } from "zod";
import {
  getEmployerProfile as fetchProfile,
  updateEmployerProfile as saveProfile,
} from "../services/employer.service.js";

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine(
    (value) => {
      try {
        const url = new URL(value);

        return ["http:", "https:"].includes(url.protocol);
      } catch {
        return false;
      }
    },
    {
      message: "Only HTTP and HTTPS URLs are allowed.",
    }
  )
  .nullable()
  .optional();

const updateSchema = z
  .object({
    companyName: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().max(3000).nullable().optional(),
    website: optionalUrl,
    logoUrl: optionalUrl,
    location: z.string().trim().max(120).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

export const getMyProfile = async (req, res, next) => {
  try {
    const user = await fetchProfile(req.user.id);

    if (!user || !user.employer) {
      return res.status(404).json({
        message: "Employer profile not found.",
      });
    }

    return res.json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (req, res, next) => {
  const validation = updateSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Validation failed.",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  try {
    const profile = await saveProfile(req.user.id, validation.data);

    return res.json({
      message: "Employer profile updated successfully.",
      profile,
    });
  } catch (error) {
    next(error);
  }
};
