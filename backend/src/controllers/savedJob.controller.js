import { z } from "zod";

import {
  getSavedJobs,
  saveJob,
  removeSavedJob,
} from "../services/savedJob.service.js";

const jobIdSchema = z.string().uuid();

export async function getMySavedJobs(req, res, next) {
  try {
    const savedJobs = await getSavedJobs(req.user.id);

    return res.json({ savedJobs });
  } catch (error) {
    next(error);
  }
}

export async function saveMyJob(req, res, next) {
  const validation = jobIdSchema.safeParse(req.params.jobId);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid job ID.",
    });
  }

  try {
    const savedJob = await saveJob(
      req.user.id,
      validation.data
    );

    return res.status(200).json({
      message: "Job saved successfully.",
      savedJob,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeMySavedJob(req, res, next) {
  const validation = jobIdSchema.safeParse(req.params.jobId);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid job ID.",
    });
  }

  try {
    await removeSavedJob(
      req.user.id,
      validation.data
    );

    return res.json({
      message: "Job removed from saved jobs.",
    });
  } catch (error) {
    next(error);
  }
}
