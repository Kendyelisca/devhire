import { prisma } from "../config/prisma.js";
import { availableJobFilter } from "../utils/jobAvailability.js";

const jobSelect = {
  id: true,
  title: true,
  location: true,
  status: true,
  moderationStatus: true,
  moderatedAt: true,
  employmentType: true,
  workplaceType: true,
  experienceLevel: true,
  salaryMin: true,
  salaryMax: true,
  currency: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
  expiresAt: true,

  employer: {
    select: {
      id: true,
      companyName: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          emailVerifiedAt: true,
        },
      },
    },
  },

  _count: {
    select: {
      applications: true,
      savedBy: true,
    },
  },
};

function serviceError(message, status) {
  return Object.assign(
    new Error(message),
    { status },
  );
}

function contains(value) {
  return {
    contains: value.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive",
  };
}

export async function getAdminJobs({
  search = "",
  status,
  moderationStatus,
  employerStatus,
  page = 1,
  limit = 20,
}) {
  const where = {};
  const normalizedSearch = search.trim();

  if (normalizedSearch) {
    where.OR = [
      {
        title: contains(normalizedSearch),
      },
      {
        employer: {
          is: {
            companyName: contains(normalizedSearch),
          },
        },
      },
    ];
  }

  if (status) {
    where.status = status;
  }

  if (moderationStatus) {
    where.moderationStatus = moderationStatus;
  }

  if (employerStatus) {
    where.employer = {
      is: {
        user: {
          is: {
            isActive: employerStatus === "active",
          },
        },
      },
    };
  }

  return prisma.$transaction(
    async (tx) => {
      const [
        jobs,
        total,
        registered,
        published,
        blocked,
        archived,
        available,
      ] = await Promise.all([
        tx.job.findMany({
          where,
          select: jobSelect,

          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],

          skip: (page - 1) * limit,
          take: limit,
        }),

        tx.job.count({ where }),

        tx.job.count(),

        tx.job.count({
          where: {
            status: "PUBLISHED",
          },
        }),

        tx.job.count({
          where: {
            moderationStatus: "BLOCKED",
          },
        }),

        tx.job.count({
          where: {
            status: "ARCHIVED",
          },
        }),

        tx.job.count({
          where: availableJobFilter(),
        }),
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        jobs,

        summary: {
          registered,
          published,
          blocked,
          archived,
          available,
        },

        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    },

    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function getAdminJobById(id) {
  return prisma.$transaction(
    async (tx) => {
      const job = await tx.job.findUnique({
        where: { id },

        select: {
          ...jobSelect,
          description: true,
          requirements: true,
          responsibilities: true,
          tags: true,
          salaryDisplay: true,
        },
      });

      if (!job) {
        return null;
      }

      const [
        applicationGroups,
        latestModeration,
        publiclyAvailable,
      ] = await Promise.all([
        tx.application.groupBy({
          by: ["status"],
          where: { jobId: id },

          _count: {
            _all: true,
          },
        }),

        tx.adminAuditLog.findFirst({
          where: {
            targetType: "JOB",
            targetId: id,

            action: {
              in: [
                "JOB_BLOCKED",
                "JOB_RESTORED",
              ],
            },
          },

          select: {
            id: true,
            actorName: true,
            action: true,
            reason: true,
            createdAt: true,
          },

          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
        }),

        tx.job.count({
          where: {
            id,
            ...availableJobFilter(),
          },
        }),
      ]);

      const applications = {
        submitted: 0,
        reviewing: 0,
        shortlisted: 0,
        interview: 0,
        hired: 0,
        rejected: 0,
        withdrawn: 0,
      };

      for (const row of applicationGroups) {
        applications[row.status.toLowerCase()] =
          row._count._all;
      }

      return {
        ...job,
        publiclyAvailable: publiclyAvailable === 1,

        statistics: {
          applications: {
            total: job._count.applications,
            ...applications,
          },

          savedJobs: job._count.savedBy,
        },

        latestModeration,
      };
    },

    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function moderateJob({
  actorId,
  jobId,
  moderationStatus,
  reason,
}) {
  if (
    !["ALLOWED", "BLOCKED"].includes(
      moderationStatus,
    )
  ) {
    throw serviceError(
      "Invalid moderation status.",
      400,
    );
  }

  const normalizedReason =
    typeof reason === "string"
      ? reason.trim()
      : "";

  if (
    normalizedReason.length < 5 ||
    normalizedReason.length > 500
  ) {
    throw serviceError(
      "Provide a reason between 5 and 500 characters.",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    const candidate = await tx.job.findUnique({
      where: { id: jobId },

      select: {
        employer: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!candidate) {
      throw serviceError("Job not found.", 404);
    }

    const employerUserId =
      candidate.employer.userId;

    // Use the same account locking order as
    // administrative account suspension.
    const accountIds = [
      ...new Set([actorId, employerUserId]),
    ].sort();

    for (const id of accountIds) {
      await tx.$queryRaw`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${id}::uuid
        FOR UPDATE
      `;
    }

    const actor = await tx.user.findUnique({
      where: { id: actorId },

      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !actor ||
      !actor.isActive ||
      actor.role !== "ADMIN"
    ) {
      throw serviceError(
        "Administrator access required.",
        403,
      );
    }

    await tx.$queryRaw`
      SELECT "id"
      FROM "jobs"
      WHERE "id" = ${jobId}::uuid
      FOR UPDATE
    `;

    const job = await tx.job.findUnique({
      where: { id: jobId },

      select: {
        id: true,
        title: true,
        status: true,
        moderationStatus: true,

        employer: {
          select: {
            id: true,
            userId: true,
            companyName: true,
          },
        },
      },
    });

    if (!job) {
      throw serviceError("Job not found.", 404);
    }

    if (job.employer.userId !== employerUserId) {
      throw serviceError(
        "Job ownership changed. Please try again.",
        409,
      );
    }

    if (
      job.moderationStatus === moderationStatus
    ) {
      throw serviceError(
        "Job already has this moderation status.",
        409,
      );
    }

    const now = new Date();
    const blocked = moderationStatus === "BLOCKED";

    const updatedJob = await tx.job.update({
      where: { id: jobId },

      data: {
        moderationStatus,
        moderatedAt: now,
      },

      select: jobSelect,
    });

    const auditLog = await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorName: actor.name,

        action: blocked
          ? "JOB_BLOCKED"
          : "JOB_RESTORED",

        targetType: "JOB",
        targetId: job.id,
        reason: normalizedReason,

        metadata: {
          jobTitle: job.title,
          employerId: job.employer.id,
          employerName: job.employer.companyName,
          publicationStatus: job.status,

          previousModerationStatus:
            job.moderationStatus,

          currentModerationStatus:
            moderationStatus,
        },
      },

      select: {
        id: true,
        action: true,
        reason: true,
        actorName: true,
        createdAt: true,
      },
    });

    const notification =
      await tx.notification.create({
        data: {
          recipientId: employerUserId,
          type: "SYSTEM",

          title: blocked
            ? "Job posting blocked"
            : "Job posting restored",

          body: (
            blocked
              ? `Your job "${job.title}" has been blocked by DevHire administration.`
              : `Administrative restrictions on "${job.title}" have been removed. Normal publication rules still apply.`
          ).slice(0, 1000),
        },

        select: {
          id: true,
          recipientId: true,
          type: true,
          title: true,
          body: true,
          readAt: true,
          createdAt: true,
          applicationId: true,
        },
      });

    return {
      job: updatedJob,
      auditLog,
      notification,
    };
  });
}
