import { prisma } from "../config/prisma.js";

const employerSelect = {
  id: true,
  userId: true,
  companyName: true,
  description: true,
  website: true,
  logoUrl: true,
  location: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  },

  _count: {
    select: {
      jobs: true,
    },
  },
};

const JOB_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "ARCHIVED",
];

const APPLICATION_STATUSES = [
  "SUBMITTED",
  "REVIEWING",
  "SHORTLISTED",
  "INTERVIEW",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

function createStatusCounts(statuses, rows) {
  const counts = Object.fromEntries(
    statuses.map((status) => [
      status.toLowerCase(),
      0,
    ]),
  );

  for (const row of rows) {
    counts[row.status.toLowerCase()] =
      row._count._all;
  }

  return {
    total: Object.values(counts).reduce(
      (sum, count) => sum + count,
      0,
    ),
    ...counts,
  };
}

export async function getAdminEmployers({
  search = "",
  status,
  verification,
  page = 1,
  limit = 20,
}) {
  const userWhere = {
    role: "EMPLOYER",
  };

  if (status === "active") {
    userWhere.isActive = true;
  }

  if (status === "suspended") {
    userWhere.isActive = false;
  }

  if (verification === "verified") {
    userWhere.emailVerifiedAt = {
      not: null,
    };
  }

  if (verification === "unverified") {
    userWhere.emailVerifiedAt = null;
  }

  const where = {
    user: {
      is: userWhere,
    },
  };

  const normalizedSearch = search.trim();

  if (normalizedSearch) {
    where.OR = [
      {
        companyName: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        user: {
          is: {
            name: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
      {
        user: {
          is: {
            email: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
    ];
  }

  return prisma.$transaction(
    async (tx) => {
      const [
        employers,
        total,
        registered,
        active,
        suspended,
      ] = await Promise.all([
        tx.employer.findMany({
          where,
          select: employerSelect,

          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],

          skip: (page - 1) * limit,
          take: limit,
        }),

        tx.employer.count({
          where,
        }),

        tx.employer.count({
          where: {
            user: {
              is: {
                role: "EMPLOYER",
              },
            },
          },
        }),

        tx.employer.count({
          where: {
            user: {
              is: {
                role: "EMPLOYER",
                isActive: true,
              },
            },
          },
        }),

        tx.employer.count({
          where: {
            user: {
              is: {
                role: "EMPLOYER",
                isActive: false,
              },
            },
          },
        }),
      ]);

      const employerIds = employers.map(
        (employer) => employer.id,
      );

      const recruitmentRows =
        employerIds.length > 0
          ? await tx.$queryRaw`
              SELECT
                j."employerId" AS "employerId",
                COUNT(a."id")::bigint
                  AS "applications",
                COUNT(a."id") FILTER (
                  WHERE a."status" = 'HIRED'
                )::bigint AS "hired"
              FROM "jobs" j
              LEFT JOIN "applications" a
                ON a."jobId" = j."id"
              WHERE j."employerId" = ANY(
                ${employerIds}::uuid[]
              )
              GROUP BY j."employerId"
            `
          : [];

      const recruitmentMap = new Map(
        recruitmentRows.map((row) => [
          row.employerId,
          {
            applications: Number(
              row.applications,
            ),
            hired: Number(row.hired),
          },
        ]),
      );

      const totalPages = Math.ceil(
        total / limit,
      );

      return {
        employers: employers.map(
          (employer) => ({
            ...employer,

            recruitment: {
              jobs: employer._count.jobs,

              applications:
                recruitmentMap.get(
                  employer.id,
                )?.applications ?? 0,

              hired:
                recruitmentMap.get(
                  employer.id,
                )?.hired ?? 0,
            },
          }),
        ),

        summary: {
          registered,
          active,
          suspended,
        },

        pagination: {
          page,
          limit,
          total,
          totalPages,

          hasNextPage:
            page < totalPages,

          hasPreviousPage:
            page > 1,
        },
      };
    },

    {
      isolationLevel: "RepeatableRead",
    },
  );
}

export async function getAdminEmployerById(id) {
  return prisma.$transaction(
    async (tx) => {
      const employer =
        await tx.employer.findFirst({
          where: {
            id,
            user: {
              is: {
                role: "EMPLOYER",
              },
            },
          },

          select: employerSelect,
        });

      if (!employer) {
        return null;
      }

      const [
        jobGroups,
        applicationGroups,
        recentJobs,
      ] = await Promise.all([
        tx.job.groupBy({
          by: ["status"],

          where: {
            employerId: employer.id,
          },

          _count: {
            _all: true,
          },
        }),

        tx.application.groupBy({
          by: ["status"],

          where: {
            job: {
              is: {
                employerId: employer.id,
              },
            },
          },

          _count: {
            _all: true,
          },
        }),

        tx.job.findMany({
          where: {
            employerId: employer.id,
          },

          select: {
            id: true,
            title: true,
            status: true,
            location: true,
            createdAt: true,
            publishedAt: true,
            expiresAt: true,

            _count: {
              select: {
                applications: true,
              },
            },
          },

          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],

          take: 5,
        }),
      ]);

      const jobs = createStatusCounts(
        JOB_STATUSES,
        jobGroups,
      );

      const applications =
        createStatusCounts(
          APPLICATION_STATUSES,
          applicationGroups,
        );

      return {
        ...employer,

        statistics: {
          jobs,

          applications: {
            ...applications,

            hiringRate:
              applications.total > 0
                ? Number(
                    (
                      applications.hired /
                      applications.total *
                      100
                    ).toFixed(2),
                  )
                : 0,
          },
        },

        recentJobs,
      };
    },

    {
      isolationLevel: "RepeatableRead",
    },
  );
}
