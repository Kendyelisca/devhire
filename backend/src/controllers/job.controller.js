import { z } from "zod";
import * as jobService from "../services/job.service.js";

const jobSchema = z
  .object({
    title: z.string().trim().min(2).max(150),
    description: z.string().trim().min(10).max(15000),
    requirements: z.string().trim().max(15000).optional(),
    responsibilities: z
      .array(z.string().trim().min(1).max(2000))
      .max(100)
      .default([]),
    tags: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
    location: z.string().trim().max(150).optional(),

    workplaceType: z.enum(["REMOTE", "HYBRID", "ONSITE"]).default("REMOTE"),

    employmentType: z.enum([
      "FULL_TIME",
      "PART_TIME",
      "CONTRACT",
      "FREELANCE",
      "INTERNSHIP",
    ]),

    experienceLevel: z
      .enum(["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD"])
      .default("JUNIOR"),

    salaryDisplay: z.string().trim().max(150).optional(),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Z]{3}$/)
      .default("BRL"),
  })
  .strict();

const updateSchema = jobSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

const idSchema = z.string().uuid();

const validationError = (res, error) => {
  return res.status(400).json({
    message: "Validation failed.",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
};

export const createJob = async (req, res, next) => {
  try {
    const validation = jobSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const job = await jobService.createJob(req.user.id, validation.data);

    return res.status(201).json({
      message: "Job published successfully.",
      job,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyJobs = async (req, res, next) => {
  try {
    const jobs = await jobService.getEmployerJobs(req.user.id);

    return res.json({ jobs });
  } catch (error) {
    next(error);
  }
};

export const getJobs = async (req, res, next) => {
  try {
    const jobs = await jobService.getPublishedJobs();

    return res.json({ jobs });
  } catch (error) {
    next(error);
  }
};

export const getJobById = async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    const job = await jobService.getPublishedJobById(id.data);

    if (!job) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    return res.json({ job });
  } catch (error) {
    next(error);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    const validation = updateSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const result = await jobService.updateJob(
      req.user.id,
      id.data,
      validation.data,
    );

    if (!result.count) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    return res.json({
      message: "Job updated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const deleteJob = async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    const result = await jobService.deleteJob(req.user.id, id.data);

    if (!result.count) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    return res.json({
      message: "Job archived successfully.",
    });
  } catch (error) {
    next(error);
  }
};
