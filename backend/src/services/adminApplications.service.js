import { prisma } from "../config/prisma.js";

const STATUSES = [
  "SUBMITTED",
  "REVIEWING",
  "SHORTLISTED",
  "INTERVIEW",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

const applicationSelect = {
  id: true,
  status: true,
  appliedAt: true,
  updatedAt: true,

  user: {
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  },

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
};

function contains(value) {
  return {
    contains: value.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive",
  };
}

export async function getAdminApplications({
  search = "",
  status,
  jobId,
  employerId,
  developerId,
  page = 1,
  limit = 20,
} = {}) {
  const where = {};

  if (search.trim()) {
    const term = search.trim();

    where.OR = [
      {
        user: {
          is: {
            name: contains(term),
          },
        },
      },
      {
        job: {
          is: {
            title: contains(term),
          },
        },
      },
      {
        job: {
          is: {
            employer: {
              is: {
                companyName: contains(term),
              },
            },
          },
        },
      },
    ];
  }

  if (status) where.status = status;
  if (jobId) where.jobId = jobId;
  if (developerId) where.userId = developerId;

  if (employerId) {
    where.job = {
      is: {
        employerId,
      },
    };
  }

  return prisma.$transaction(
    async (tx) => {
      const [applications, total, grouped] =
        await Promise.all([
          tx.application.findMany({
            where,
            select: applicationSelect,

            orderBy: [
              { appliedAt: "desc" },
              { id: "desc" },
            ],

            skip: (page - 1) * limit,
            take: limit,
          }),

          tx.application.count({ where }),

          tx.application.groupBy({
            by: ["status"],
            _count: {
              _all: true,
            },
          }),
        ]);

      const summary = Object.fromEntries(
        STATUSES.map((item) => [
          item.toLowerCase(),
          0,
        ]),
      );

      for (const item of grouped) {
        summary[item.status.toLowerCase()] =
          item._count._all;
      }

      summary.total = grouped.reduce(
        (sum, item) => sum + item._count._all,
        0,
      );

      summary.hiringRate = summary.total
        ? Number(
            (
              (summary.hired / summary.total) * 100
            ).toFixed(2),
          )
        : 0;

      const totalPages = Math.ceil(total / limit);

      return {
        applications,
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

export async function getAdminApplicationById(id) {
  return prisma.application.findUnique({
    where: { id },
    select: applicationSelect,
  });
}
