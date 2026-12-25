import { createHash } from "node:crypto";
import { prisma } from "../config/prisma.js";

const jobInclude = {
  employer: {
    select: {
      id: true,
      companyName: true,
      logoUrl: true,
      website: true,
      location: true,
    },
  },
};

const getEmployer = async (userId) => {
  const employer = await prisma.employer.findUnique({
    where: { userId },
  });

  if (!employer) {
    throw Object.assign(new Error("Employer profile not found."), {
      status: 404,
    });
  }

  return employer;
};

const canonicalize = (value) => {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((key) => value[key] !== undefined)
        .map((key) => [
          key,
          canonicalize(value[key]),
        ])
    );
  }

  return value;
};

const hashJobPayload = (data) => {
  return createHash("sha256")
    .update(JSON.stringify(canonicalize(data)))
    .digest("hex");
};

const buildCreationData = (employerId, data) => {
  const { status = "PUBLISHED", ...jobData } = data;

  if (
    jobData.expiresAt &&
    jobData.expiresAt.getTime() <= Date.now()
  ) {
    const error = new Error(
      "Expiration date must be in the future."
    );

    error.status = 400;
    throw error;
  }

  if (!["DRAFT", "PUBLISHED"].includes(status)) {
    const error = new Error("Invalid job creation status.");
    error.status = 400;
    throw error;
  }

  return {
    ...jobData,
    employerId,
    isRemote: jobData.workplaceType === "REMOTE",
    status,
    publishedAt: status === "PUBLISHED" ? new Date() : null,
  };
};

const findCreationRequest = (employerId, requestKey) => {
  return prisma.jobCreationRequest.findUnique({
    where: {
      employerId_requestKey: {
        employerId,
        requestKey,
      },
    },
    include: {
      job: {
        include: jobInclude,
      },
    },
  });
};

const resolveCreationRequest = (request, payloadHash) => {
  if (request.payloadHash !== payloadHash) {
    const error = new Error(
      "This idempotency key was already used with different job information."
    );

    error.status = 409;
    throw error;
  }

  return {
    job: request.job,
    replayed: true,
  };
};

export const createJob = async (userId, data) => {
  const employer = await getEmployer(userId);

  return prisma.job.create({
    data: buildCreationData(employer.id, data),
    include: jobInclude,
  });
};

export const createJobIdempotent = async (
  userId,
  data,
  requestKey
) => {
  const employer = await getEmployer(userId);

  const normalizedKey = requestKey.toLowerCase();

  const payloadHash = hashJobPayload(data);

  const existing = await findCreationRequest(
    employer.id,
    normalizedKey
  );

  if (existing) {
    return resolveCreationRequest(existing, payloadHash);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const job = await tx.job.create({
        data: buildCreationData(employer.id, data),
        include: jobInclude,
      });

      await tx.jobCreationRequest.create({
        data: {
          employerId: employer.id,
          requestKey: normalizedKey,
          payloadHash,
          jobId: job.id,
        },
      });

      return {
        job,
        replayed: false,
      };
    });
  } catch (error) {
    if (error.code !== "P2002") {
      throw error;
    }

    // A concurrent request may have committed first.
    // The losing transaction has already been rolled back.
    const committedRequest = await findCreationRequest(
      employer.id,
      normalizedKey
    );

    if (!committedRequest) {
      throw error;
    }

    return resolveCreationRequest(
      committedRequest,
      payloadHash
    );
  }
};

export const getEmployerJobs = async (userId) => {
  const employer = await getEmployer(userId);

  return prisma.job.findMany({
    where: {
      employerId: employer.id,
      status: { not: "ARCHIVED" },
    },
    include: jobInclude,
    orderBy: { createdAt: "desc" },
  });
};

export const getPublishedJobs = async () => {
  return prisma.job.findMany({
    where: {
      status: "PUBLISHED",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: jobInclude,
    orderBy: { publishedAt: "desc" },
  });
};

export const getPublishedJobById = async (id) => {
  return prisma.job.findFirst({
    where: {
      id,
      status: "PUBLISHED",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: jobInclude,
  });
};

export const updateJob = async (userId, id, data) => {
  const employer = await getEmployer(userId);

  const updatedData = { ...data };

  if (data.workplaceType !== undefined) {
    updatedData.isRemote = data.workplaceType === "REMOTE";
  }

  return prisma.job.updateMany({
    where: {
      id,
      employerId: employer.id,
      status: { not: "ARCHIVED" },
    },
    data: updatedData,
  });
};

export const deleteJob = async (userId, id) => {
  const employer = await getEmployer(userId);

  return prisma.job.updateMany({
    where: {
      id,
      employerId: employer.id,
      status: { not: "ARCHIVED" },
    },
    data: {
      status: "ARCHIVED",
    },
  });
};

const jobStatusTransitions = {
  DRAFT: ["PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["CLOSED", "ARCHIVED"],
  CLOSED: ["PUBLISHED", "ARCHIVED"],
  ARCHIVED: [],
};

const lifecycleError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const updateJobStatus = async (userId, id, nextStatus) => {
  const employer = await getEmployer(userId);

  const job = await prisma.job.findFirst({
    where: {
      id,
      employerId: employer.id,
    },
  });

  if (!job) {
    throw lifecycleError("Job not found.", 404);
  }

  if (job.status === nextStatus) {
    return prisma.job.findFirst({
      where: {
        id,
        employerId: employer.id,
      },
      include: jobInclude,
    });
  }

  const allowedTransitions =
    jobStatusTransitions[job.status] || [];

  if (!allowedTransitions.includes(nextStatus)) {
    throw lifecycleError(
      `Cannot change job status from ${job.status} to ${nextStatus}.`,
      409
    );
  }

  const now = new Date();

  const data = {
    status: nextStatus,
  };

  if (nextStatus === "PUBLISHED") {
    if (job.expiresAt && job.expiresAt <= now) {
      throw lifecycleError(
        "Update the expiration date before publishing this job.",
        409
      );
    }

    if (
      !job.title ||
      job.title.trim().length < 2 ||
      !job.description ||
      job.description.trim().length < 10
    ) {
      throw lifecycleError(
        "Complete the required job information before publishing.",
        400
      );
    }

    data.publishedAt = job.publishedAt || now;
  }

  return prisma.$transaction(async (tx) => {
    const result = await tx.job.updateMany({
      where: {
        id,
        employerId: employer.id,
        status: job.status,
        updatedAt: job.updatedAt,
      },
      data,
    });

    if (!result.count) {
      throw lifecycleError(
        "This job was modified by another request. Refresh and try again.",
        409
      );
    }

    return tx.job.findFirst({
      where: {
        id,
        employerId: employer.id,
      },
      include: jobInclude,
    });
  });
};

export const getEmployerJobById = async (userId, id) => {
  const employer = await getEmployer(userId);

  return prisma.job.findFirst({
    where: {
      id,
      employerId: employer.id,
    },
    include: jobInclude,
  });
};
