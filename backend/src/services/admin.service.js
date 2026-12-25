import { prisma } from "../config/prisma.js";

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
    statuses.map((status) => [status, 0]),
  );

  for (const row of rows) {
    counts[row.status] = row._count._all;
  }

  return counts;
}

export async function getPlatformStatistics() {
  const now = new Date();

  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, index) => {
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - (6 - index));

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);

    return {
      date: start.toISOString().slice(0, 10),
      start,
      end,
    };
  });

  const [
    totalUsers,
    developers,
    employers,
    administrators,
    activeUsers,
    suspendedUsers,
    verifiedUsers,
    jobRows,
    applicationRows,
    ...dailyRegistrations
  ] = await prisma.$transaction(
    [
      prisma.user.count(),

      prisma.user.count({
        where: { role: "DEVELOPER" },
      }),

      prisma.user.count({
        where: { role: "EMPLOYER" },
      }),

      prisma.user.count({
        where: { role: "ADMIN" },
      }),

      prisma.user.count({
        where: { isActive: true },
      }),

      prisma.user.count({
        where: { isActive: false },
      }),

      prisma.user.count({
        where: {
          emailVerifiedAt: { not: null },
        },
      }),

      prisma.job.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),

      prisma.application.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),

      ...days.map(({ start, end }) =>
        prisma.user.count({
          where: {
            createdAt: {
              gte: start,
              lt: end,
              lte: now,
            },
          },
        }),
      ),
    ],
    {
      isolationLevel: "RepeatableRead",
    },
  );

  const jobs = createStatusCounts(
    JOB_STATUSES,
    jobRows,
  );

  const applications = createStatusCounts(
    APPLICATION_STATUSES,
    applicationRows,
  );

  const totalJobs = Object.values(jobs).reduce(
    (sum, count) => sum + count,
    0,
  );

  const totalApplications = Object.values(
    applications,
  ).reduce(
    (sum, count) => sum + count,
    0,
  );

  const hiringRate = totalApplications
    ? Number(
        (
          (applications.HIRED / totalApplications) *
          100
        ).toFixed(2),
      )
    : 0;

  return {
    users: {
      total: totalUsers,
      developers,
      employers,
      administrators,
      active: activeUsers,
      suspended: suspendedUsers,
      verified: verifiedUsers,

      unverified: totalUsers - verifiedUsers,

      recentRegistrations: dailyRegistrations.reduce(
        (sum, count) => sum + count,
        0,
      ),
    },

    jobs: {
      total: totalJobs,
      published: jobs.PUBLISHED,
      draft: jobs.DRAFT,
      closed: jobs.CLOSED,
      archived: jobs.ARCHIVED,
    },

    applications: {
      total: totalApplications,
      submitted: applications.SUBMITTED,
      reviewing: applications.REVIEWING,
      shortlisted: applications.SHORTLISTED,
      interview: applications.INTERVIEW,
      hired: applications.HIRED,
      rejected: applications.REJECTED,
      withdrawn: applications.WITHDRAWN,
      hiringRate,
    },

    growth: {
      registrations: days.map((day, index) => ({
        date: day.date,
        count: dailyRegistrations[index],
      })),
    },

    generatedAt: new Date().toISOString(),
  };
}
