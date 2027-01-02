import { z } from "zod";
import * as applicationService from "../services/application.service.js";

const idSchema = z.string().uuid();

const applicationSchema = z.object({
  coverLetter: z.string().trim().max(10000).optional(),
});

const statusSchema = z
  .object({
    status: z.enum([
      "REVIEWING",
      "SHORTLISTED",
      "INTERVIEW",
      "HIRED",
      "REJECTED",
    ]),
  })
  .strict();

const handleError = (error, res, next) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      message: "Validation failed.",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  next(error);
};

export const submitApplication = async (req, res, next) => {
  try {
    const jobId = idSchema.parse(req.params.id);

    const data = applicationSchema.parse(req.body || {});

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload your CV.",
      });
    }

    const application = await applicationService.submitApplication(
      req.user.id,
      jobId,
      data.coverLetter,
      req.file,
    );

    res.status(201).json({
      message: "Application submitted successfully.",
      application,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const getDeveloperApplications = async (req, res, next) => {
  try {
    const applications = await applicationService.getDeveloperApplications(
      req.user.id,
    );

    res.json({ applications });
  } catch (error) {
    next(error);
  }
};

export const withdrawApplication = async (req, res, next) => {
  try {
    const applicationId = idSchema.parse(req.params.id);

    await applicationService.withdrawApplication(req.user.id, applicationId);

    res.json({
      message: "Application withdrawn successfully.",
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const getEmployerApplications = async (req, res, next) => {
  try {
    const applications = await applicationService.getEmployerApplications(
      req.user.id,
    );

    res.json({ applications });
  } catch (error) {
    next(error);
  }
};

export const updateApplicationStatus = async (req, res, next) => {
  try {
    const applicationId = idSchema.parse(req.params.id);
    const { status } = statusSchema.parse(req.body);

    await applicationService.updateApplicationStatus(
      req.user.id,
      applicationId,
      status,
    );

    res.json({
      message: "Application status updated successfully.",
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const downloadApplicationCV = async (req, res, next) => {
  try {
    const applicationId = idSchema.parse(req.params.id);

    const cv = await applicationService.getApplicationCV(
      req.user.id,
      applicationId,
    );

    if (res.destroyed || res.writableEnded) {
      return;
    }

    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-site");

    res.attachment(cv.fileName);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(cv.fileSize));

    return res.end(cv.buffer);
  } catch (error) {
    handleError(error, res, next);
  }
};
