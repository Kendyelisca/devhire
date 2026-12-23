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

export const createJob = async (userId, data) => {
  const employer = await getEmployer(userId);

  return prisma.job.create({
    data: {
      ...data,
      employerId: employer.id,
      isRemote: data.workplaceType === "REMOTE",
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
    include: jobInclude,
  });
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
