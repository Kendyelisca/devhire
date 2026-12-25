import { availableJobFilter } from "../utils/jobAvailability.js";
import { prisma } from "../config/prisma.js";
import { emitToUser } from "../realtime/socket.js";

import {
  notifyApplicationReceived,
  notifyApplicationStatusChanged,
  notifyApplicationWithdrawn,
} from "./recruitmentNotification.service.js";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CV_DIRECTORY = fileURLToPath(
  new URL("../../uploads/cvs/", import.meta.url),
);

const createError = (message, status) =>
  Object.assign(new Error(message), { status });

const applicationInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  job: {
    include: {
      employer: {
        select: {
          id: true,
          companyName: true,
        },
      },
    },
  },
  cv: {
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      fileSize: true,
      createdAt: true,
    },
  },
};

const activeStatuses = ["SUBMITTED", "REVIEWING", "SHORTLISTED", "INTERVIEW"];

const statusTransitions = {
  SUBMITTED: ["REVIEWING", "SHORTLISTED", "REJECTED"],
  REVIEWING: ["SHORTLISTED", "INTERVIEW", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "HIRED", "REJECTED"],
  INTERVIEW: ["HIRED", "REJECTED"],
};

export const submitApplication = async (userId, jobId, coverLetter, file) => {
  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw createError("Developer profile not found.", 404);
  }

  const storageKey = `${randomUUID()}.pdf`;
  const filePath = path.join(CV_DIRECTORY, storageKey);

  await mkdir(CV_DIRECTORY, { recursive: true });

  await writeFile(filePath, file.buffer, {
    flag: "wx",
    mode: 0o600,
  });

  let committed;

  try {
    committed = await prisma.$transaction(async (tx) => {
      const job = await tx.job.findFirst({
        where: {
          id: jobId,
          ...availableJobFilter(),
        },
        include: {
          employer: {
            select: {
              userId: true,
            },
          },
        },
      });

      if (!job) {
        throw createError("This vacancy is no longer available.", 404);
      }

      // Serialize application submission against account suspension.
      await tx.$queryRaw`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${job.employer.userId}::uuid
        FOR UPDATE
      `;

      const availableJob = await tx.job.findFirst({
        where: {
          id: jobId,
          ...availableJobFilter(),
        },
        select: {
          id: true,
        },
      });

      if (!availableJob) {
        throw createError(
          "This vacancy is no longer available.",
          404,
        );
      }

      const existingApplication = await tx.application.findUnique({
        where: {
          userId_jobId: {
            userId,
            jobId,
          },
        },
      });

      if (existingApplication) {
        throw createError("You have already applied for this vacancy.", 409);
      }

      const cv = await tx.cV.create({
        data: {
          developerProfileId: profile.id,
          fileName: path
            .basename(file.originalname)
            .replace(/[\x00-\x1F\x7F]/g, "")
            .slice(0, 255),
          storageKey,
          mimeType: "application/pdf",
          fileSize: file.size,
        },
      });

      const application = await tx.application.create({
        data: {
          userId,
          jobId,
          cvId: cv.id,
          coverLetter: coverLetter || null,
          status: "SUBMITTED",
        },
        include: applicationInclude,
      });

      await notifyApplicationReceived(tx, {
        employerUserId: job.employer.userId,
        applicationId: application.id,
        jobTitle: job.title,
      });

      return {
        application,
        recipientId: job.employer.userId,
      };
    });
  } catch (error) {
    await unlink(filePath).catch((cleanupError) => {
      console.error("CV cleanup failed:", cleanupError);
    });

    if (error.code === "P2002") {
      throw createError("You have already applied for this vacancy.", 409);
    }

    throw error;
  }

  emitToUser(
    committed.recipientId,
    "notification:changed",
    {
      type: "APPLICATION_RECEIVED",
      applicationId: committed.application.id,
    },
  );

  return committed.application;
};

export const getDeveloperApplications = async (userId) => {
  return prisma.application.findMany({
    where: { userId },
    include: applicationInclude,
    orderBy: {
      appliedAt: "desc",
    },
  });
};

export const withdrawApplication = async (userId, applicationId) => {
  const committed = await prisma.$transaction(async (tx) => {
    const result = await tx.application.updateMany({
      where: {
        id: applicationId,
        userId,
        status: {
          in: activeStatuses,
        },
      },
      data: {
        status: "WITHDRAWN",
      },
    });

    if (!result.count) {
      throw createError(
        "Application not found or cannot be withdrawn.",
        404,
      );
    }

    const application = await tx.application.findFirst({
      where: {
        id: applicationId,
        userId,
      },
      select: {
        id: true,
        job: {
          select: {
            title: true,
            employer: {
              select: {
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw createError("Application not found.", 404);
    }

    await notifyApplicationWithdrawn(tx, {
      employerUserId: application.job.employer.userId,
      applicationId: application.id,
      jobTitle: application.job.title,
    });

    return {
      recipientId: application.job.employer.userId,
    };
  });

  emitToUser(
    committed.recipientId,
    "notification:changed",
    {
      type: "APPLICATION_WITHDRAWN",
      applicationId,
    },
  );

  return { success: true };
};


export const getEmployerApplications = async (userId) => {
  return prisma.application.findMany({
    where: {
      job: {
        employer: {
          userId,
        },
      },
    },
    include: applicationInclude,
    orderBy: {
      appliedAt: "desc",
    },
  });
};

export const updateApplicationStatus = async (
  userId,
  applicationId,
  status,
) => {
  const committed = await prisma.$transaction(async (tx) => {
    const application = await tx.application.findFirst({
      where: {
        id: applicationId,
        job: {
          employer: {
            userId,
          },
        },
      },
      select: {
        id: true,
        userId: true,
        status: true,
        job: {
          select: {
            title: true,
          },
        },
      },
    });

    if (!application) {
      throw createError("Application not found.", 404);
    }

    if (application.status === status) {
      return {
        changed: false,
      };
    }

    const allowedStatuses =
      statusTransitions[application.status] || [];

    if (!allowedStatuses.includes(status)) {
      throw createError(
        "This application status transition is not allowed.",
        409,
      );
    }

    const result = await tx.application.updateMany({
      where: {
        id: applicationId,
        status: application.status,
        job: {
          employer: {
            userId,
          },
        },
      },
      data: { status },
    });

    if (!result.count) {
      throw createError(
        "Application status changed. Please refresh and try again.",
        409,
      );
    }

    const notification = await notifyApplicationStatusChanged(tx, {
      developerUserId: application.userId,
      applicationId: application.id,
      jobTitle: application.job.title,
      status,
    });

    return {
      changed: true,
      recipientId: application.userId,
      notificationType: notification.type,
    };
  });

  if (committed.changed) {
    emitToUser(
      committed.recipientId,
      "notification:changed",
      {
        type: committed.notificationType,
        applicationId,
        status,
      },
    );
  }

  return { success: true };
};


export const getApplicationCV = async (userId, applicationId) => {
  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      job: {
        employer: {
          userId,
        },
      },
    },
    select: {
      cv: true,
    },
  });

  if (!application?.cv) {
    throw createError("CV not found.", 404);
  }

  const { storageKey, fileName } = application.cv;

  if (!/^[a-f0-9-]{36}\.pdf$/i.test(storageKey)) {
    throw createError("Invalid CV storage reference.", 500);
  }

  return {
    filePath: path.join(CV_DIRECTORY, storageKey),
    fileName,
  };
};
