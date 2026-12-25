import { prisma } from "../config/prisma.js";

const reportSelect = {
  id: true,
  jobId: true,
  category: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  reviewedAt: true,
  resolvedAt: true,

  job: {
    select: {
      id: true,
      title: true,
      status: true,
      moderationStatus: true,

      employer: {
        select: {
          id: true,
          companyName: true,
        },
      },
    },
  },

  reporter: {
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
    },
  },

  reviewer: {
    select: {
      id: true,
      name: true,
    },
  },
};

const transitions = {
  PENDING: ["INVESTIGATING"],
  INVESTIGATING: ["RESOLVED", "DISMISSED"],
  RESOLVED: [],
  DISMISSED: [],
};

const auditActions = {
  INVESTIGATING: "REPORT_INVESTIGATING",
  RESOLVED: "REPORT_RESOLVED",
  DISMISSED: "REPORT_DISMISSED",
};

function serviceError(message, status) {
  return Object.assign(new Error(message), {
    status,
  });
}

function contains(value) {
  return {
    contains: value.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive",
  };
}

export async function getAdminReports({
  search = "",
  status,
  category,
  page = 1,
  limit = 20,
}) {
  const where = {};

  if (status) where.status = status;
  if (category) where.category = category;

  if (search.trim()) {
    const query = contains(search.trim());

    where.OR = [
      {
        job: {
          is: {
            title: query,
          },
        },
      },
      {
        job: {
          is: {
            employer: {
              is: {
                companyName: query,
              },
            },
          },
        },
      },
      {
        reporter: {
          is: {
            name: query,
          },
        },
      },
      {
        reporter: {
          is: {
            email: query,
          },
        },
      },
    ];
  }

  return prisma.$transaction(
    async (tx) => {
      const [reports, total, groups] =
        await Promise.all([
          tx.jobReport.findMany({
            where,
            select: reportSelect,

            orderBy: [
              { createdAt: "desc" },
              { id: "desc" },
            ],

            skip: (page - 1) * limit,
            take: limit,
          }),

          tx.jobReport.count({ where }),

          tx.jobReport.groupBy({
            by: ["status"],
            _count: {
              _all: true,
            },
          }),
        ]);

      const summary = {
        total: 0,
        pending: 0,
        investigating: 0,
        resolved: 0,
        dismissed: 0,
      };

      for (const group of groups) {
        const count = group._count._all;

        summary[group.status.toLowerCase()] = count;
        summary.total += count;
      }

      const totalPages = Math.ceil(total / limit);

      return {
        reports,
        summary,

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

export async function getAdminReportById(id) {
  return prisma.$transaction(
    async (tx) => {
      const report = await tx.jobReport.findUnique({
        where: { id },

        select: {
          ...reportSelect,
          description: true,
          resolution: true,

          job: {
            select: {
              id: true,
              title: true,
              description: true,
              requirements: true,
              status: true,
              moderationStatus: true,
              location: true,
              publishedAt: true,
              expiresAt: true,

              employer: {
                select: {
                  id: true,
                  companyName: true,
                },
              },
            },
          },
        },
      });

      if (!report) return null;

      const [relatedReports, history] =
        await Promise.all([
          tx.jobReport.count({
            where: {
              jobId: report.jobId,
            },
          }),

          tx.adminAuditLog.findMany({
            where: {
              targetType: "JOB_REPORT",
              targetId: id,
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

            take: 20,
          }),
        ]);

      return {
        ...report,
        relatedReports,
        history,
      };
    },
    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function updateReportStatus({
  actorId,
  reportId,
  status,
  reason,
}) {
  const normalizedReason =
    typeof reason === "string"
      ? reason.trim()
      : "";

  if (
    !Object.hasOwn(auditActions, status) ||
    normalizedReason.length < 5 ||
    normalizedReason.length > 500
  ) {
    throw serviceError(
      "Invalid investigation decision.",
      400,
    );
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id"
      FROM "users"
      WHERE "id" = ${actorId}::uuid
      FOR UPDATE
    `;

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
      FROM "job_reports"
      WHERE "id" = ${reportId}::uuid
      FOR UPDATE
    `;

    const report = await tx.jobReport.findUnique({
      where: { id: reportId },

      select: {
        id: true,
        jobId: true,
        reporterId: true,
        status: true,

        job: {
          select: {
            title: true,
          },
        },
      },
    });

    if (!report) {
      throw serviceError(
        "Report not found.",
        404,
      );
    }

    if (
      !transitions[report.status]?.includes(status)
    ) {
      throw serviceError(
        "This investigation status transition is not allowed.",
        409,
      );
    }

    const now = new Date();

    const terminal =
      status === "RESOLVED" ||
      status === "DISMISSED";

    const updatedReport = await tx.jobReport.update({
      where: {
        id: reportId,
      },

      data: {
        status,
        reviewerId: actor.id,
        reviewedAt: now,

        ...(terminal
          ? {
              resolution: normalizedReason,
              resolvedAt: now,
            }
          : {}),
      },

      select: reportSelect,
    });

    const auditLog = await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorName: actor.name,
        action: auditActions[status],
        targetType: "JOB_REPORT",
        targetId: report.id,
        reason: normalizedReason,

        metadata: {
          jobId: report.jobId,
          previousStatus: report.status,
          currentStatus: status,
        },
      },

      select: {
        id: true,
        action: true,
        actorName: true,
        reason: true,
        createdAt: true,
      },
    });

    let notification = null;

    if (terminal) {
      notification = await tx.notification.create({
        data: {
          recipientId: report.reporterId,
          type: "SYSTEM",
          title: "Vacancy report reviewed",

          body: (
            status === "RESOLVED"
              ? `Our review of your report concerning "${report.job.title}" is complete. Thank you for helping keep DevHire safe.`
              : `Our review of your report concerning "${report.job.title}" is complete. No further action is planned on this report at this time.`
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
    }

    return {
      report: updatedReport,
      auditLog,
      notification,
    };
  });
}
