import { prisma } from "../config/prisma.js";

const jobInclude = {
  employer: {
    select: {
      id: true,
      companyName: true,
      logoUrl: true,
      location: true,
    },
  },
};

function availableJobFilter() {
  return {
    status: "PUBLISHED",
    OR: [
      { expiresAt: null },
      { expiresAt: { gt: new Date() } },
    ],
  };
}

function createError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function getSavedJobs(userId) {
  return prisma.savedJob.findMany({
    where: {
      userId,
      job: availableJobFilter(),
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      jobId: true,
      createdAt: true,
      job: {
        include: jobInclude,
      },
    },
  });
}

export async function saveJob(userId, jobId) {
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      ...availableJobFilter(),
    },
    select: {
      id: true,
    },
  });

  if (!job) {
    throw createError("Job is no longer available.", 404);
  }

  try {
    return await prisma.savedJob.upsert({
      where: {
        userId_jobId: {
          userId,
          jobId,
        },
      },
      update: {},
      create: {
        userId,
        jobId,
      },
      select: {
        id: true,
        jobId: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      const existing = await prisma.savedJob.findUnique({
        where: {
          userId_jobId: {
            userId,
            jobId,
          },
        },
        select: {
          id: true,
          jobId: true,
          createdAt: true,
        },
      });

      if (existing) {
        return existing;
      }
    }

    if (error.code === "P2003") {
      throw createError("Job is no longer available.", 404);
    }

    throw error;
  }
}

export async function removeSavedJob(userId, jobId) {
  await prisma.savedJob.deleteMany({
    where: {
      userId,
      jobId,
    },
  });
}
