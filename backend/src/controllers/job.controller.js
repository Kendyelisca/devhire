import {
  jobSearchSchema,
  searchPublishedJobs,
} from "../services/jobSearch.service.js";

import { z } from "zod";
import * as jobService from "../services/job.service.js";

const expirationSchema = z
  .iso.datetime({ offset: true })
  .refine(
    (value) => new Date(value).getTime() > Date.now(),
    {
      message: "Expiration date must be in the future.",
    }
  )
  .transform((value) => new Date(value))
  .nullable();

const jobFields = {
  expiresAt: expirationSchema.optional(),

  title: z.string().trim().min(2).max(150),

  description: z.string().trim().min(10).max(15000),

  requirements: z.string().trim().max(15000).optional(),

  responsibilities: z
    .array(z.string().trim().min(1).max(2000))
    .max(100),

  tags: z
    .array(z.string().trim().min(1).max(80))
    .max(30),

  location: z.string().trim().max(150).optional(),

  workplaceType: z.enum([
    "REMOTE",
    "HYBRID",
    "ONSITE",
  ]),

  employmentType: z.enum([
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
    "FREELANCE",
    "INTERNSHIP",
  ]),

  experienceLevel: z.enum([
    "ENTRY",
    "JUNIOR",
    "MID",
    "SENIOR",
    "LEAD",
  ]),

  salaryDisplay: z.string().trim().max(150).optional(),

  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/),
};

const jobSchema = z
  .object({
    ...jobFields,
    responsibilities: jobFields.responsibilities.default([]),
    tags: jobFields.tags.default([]),
    workplaceType: jobFields.workplaceType.default("REMOTE"),
    experienceLevel: jobFields.experienceLevel.default("JUNIOR"),
    currency: jobFields.currency.default("BRL"),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  })
  .strict();

const idempotentJobSchema = jobSchema.extend({
  expiresAt: z
    .iso.datetime({ offset: true })
    .transform((value) => new Date(value))
    .nullable()
    .optional(),
});

const idempotencyKeySchema = z.string().uuid();

const updateSchema = z
  .object(jobFields)
  .partial()
  .strict()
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
    const rawKey = req.get("Idempotency-Key");

    let requestKey;

    if (rawKey !== undefined) {
      const keyValidation =
        idempotencyKeySchema.safeParse(rawKey);

      if (!keyValidation.success) {
        return res.status(400).json({
          message: "Invalid idempotency key.",
          errors: [
            {
              field: "Idempotency-Key",
              message: "A valid UUID is required.",
            },
          ],
        });
      }

      requestKey = keyValidation.data;
    }

    const schema = requestKey
      ? idempotentJobSchema
      : jobSchema;

    const validation = schema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    let job;
    let replayed = false;

    if (requestKey) {
      const result =
        await jobService.createJobIdempotent(
          req.user.id,
          validation.data,
          requestKey
        );

      job = result.job;
      replayed = result.replayed;

      res.set(
        "Idempotency-Replayed",
        String(replayed)
      );
    } else {
      job = await jobService.createJob(
        req.user.id,
        validation.data
      );
    }

    return res.status(replayed ? 200 : 201).json({
      message: replayed
        ? "Job creation request already completed."
        : job.status === "DRAFT"
          ? "Job draft saved successfully."
          : "Job published successfully.",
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
    if (Object.keys(req.query).length === 0) {
      const jobs = await jobService.getPublishedJobs();

      return res.json({ jobs });
    }

    const parsed = jobSearchSchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Invalid search parameters.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await searchPublishedJobs(parsed.data);

    return res.json(result);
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

const jobStatusSchema = z
  .object({
    status: z.enum([
      "PUBLISHED",
      "CLOSED",
      "ARCHIVED",
    ]),
  })
  .strict();

export const updateJobStatus = async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    const validation = jobStatusSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const job = await jobService.updateJobStatus(
      req.user.id,
      id.data,
      validation.data.status
    );

    const messages = {
      PUBLISHED: "Job is now published.",
      CLOSED: "Job closed successfully.",
      ARCHIVED: "Job archived successfully.",
    };

    return res.json({
      message: messages[job.status] || "Job status updated.",
      job,
    });
  } catch (error) {
    next(error);
  }
};

export const getEmployerJobById = async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);

    if (!id.success) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    const job = await jobService.getEmployerJobById(
      req.user.id,
      id.data
    );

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
