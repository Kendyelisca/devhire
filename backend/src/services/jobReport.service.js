import { prisma } from "../config/prisma.js";
import { availableJobFilter } from "../utils/jobAvailability.js";

const reportSelect = {
  id: true,
  jobId: true,
  category: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  resolvedAt: true,

  job: {
    select: {
      id: true,
      title: true,
      employer: {
        select: {
          companyName: true,
        },
      },
    },
  },
};

function serviceError(message, status) {
  return Object.assign(new Error(message), {
    status,
  });
}

export async function submitJobReport({
  reporterId,
  jobId,
  category,
  description,
}) {
  try {
    return await prisma.$transaction(async (tx) => {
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

      const employerUserId = candidate.employer.userId;

      const accountIds = [
        ...new Set([reporterId, employerUserId]),
      ].sort();

      for (const id of accountIds) {
        await tx.$queryRaw`
          SELECT "id"
          FROM "users"
          WHERE "id" = ${id}::uuid
          FOR UPDATE
        `;
      }

      const reporter = await tx.user.findUnique({
        where: { id: reporterId },
        select: {
          role: true,
          isActive: true,
        },
      });

      if (
        !reporter ||
        !reporter.isActive ||
        reporter.role !== "DEVELOPER"
      ) {
        throw serviceError(
          "Developer access required.",
          403,
        );
      }

      await tx.$queryRaw`
        SELECT "id"
        FROM "jobs"
        WHERE "id" = ${jobId}::uuid
        FOR UPDATE
      `;

      const existing = await tx.jobReport.findUnique({
        where: {
          jobId_reporterId: {
            jobId,
            reporterId,
          },
        },
        select: {
          id: true,
        },
      });

      if (existing) {
        throw serviceError(
          "You have already reported this vacancy.",
          409,
        );
      }

      const job = await tx.job.findFirst({
        where: {
          id: jobId,
          ...availableJobFilter(),
        },
        select: {
          id: true,
          employer: {
            select: {
              userId: true,
            },
          },
        },
      });

      if (
        !job ||
        job.employer.userId !== employerUserId
      ) {
        throw serviceError(
          "This vacancy is no longer available.",
          404,
        );
      }

      return tx.jobReport.create({
        data: {
          reporterId,
          jobId,
          category,
          description: description.trim(),
        },
        select: reportSelect,
      });
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw serviceError(
        "You have already reported this vacancy.",
        409,
      );
    }

    throw error;
  }
}

export async function getMyJobReports({
  reporterId,
  page = 1,
  limit = 20,
}) {
  const where = { reporterId };

  return prisma.$transaction(
    async (tx) => {
      const [reports, total] = await Promise.all([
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
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        reports,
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
