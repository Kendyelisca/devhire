import { prisma } from "../config/prisma.js";

const ACTIONS = [
  "USER_SUSPENDED",
  "USER_REACTIVATED",
  "JOB_BLOCKED",
  "JOB_RESTORED",
  "REPORT_INVESTIGATING",
  "REPORT_RESOLVED",
  "REPORT_DISMISSED",
];

const auditSelect = {
  id: true,
  actorId: true,
  actorName: true,
  action: true,
  targetType: true,
  targetId: true,
  reason: true,
  createdAt: true,
};

function contains(value) {
  return {
    contains: value.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive",
  };
}

export async function getAdminAuditLogs({
  search = "",
  action,
  targetType,
  actorId,
  targetId,
  from,
  to,
  page = 1,
  limit = 20,
} = {}) {
  const where = {};

  if (search.trim()) {
    const term = search.trim();

    where.OR = [
      { actorName: contains(term) },
      { reason: contains(term) },
    ];
  }

  if (action) where.action = action;
  if (targetType) where.targetType = targetType;
  if (actorId) where.actorId = actorId;
  if (targetId) where.targetId = targetId;

  if (from || to) {
    where.createdAt = {};

    if (from) {
      where.createdAt.gte = new Date(from);
    }

    if (to) {
      where.createdAt.lt = new Date(to);
    }
  }

  return prisma.$transaction(
    async (tx) => {
      const now = new Date();

      const last24Hours = new Date(
        now.getTime() - 24 * 60 * 60 * 1000,
      );

      const last7Days = new Date(
        now.getTime() - 7 * 24 * 60 * 60 * 1000,
      );

      const [
        logs,
        total,
        registered,
        recent24Hours,
        recent7Days,
        groupedActions,
      ] = await Promise.all([
        tx.adminAuditLog.findMany({
          where,
          select: auditSelect,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),

        tx.adminAuditLog.count({ where }),

        tx.adminAuditLog.count(),

        tx.adminAuditLog.count({
          where: {
            createdAt: {
              gte: last24Hours,
              lte: now,
            },
          },
        }),

        tx.adminAuditLog.count({
          where: {
            createdAt: {
              gte: last7Days,
              lte: now,
            },
          },
        }),

        tx.adminAuditLog.groupBy({
          by: ["action"],
          _count: {
            _all: true,
          },
        }),
      ]);

      const byAction = Object.fromEntries(
        ACTIONS.map((item) => [item, 0]),
      );

      for (const item of groupedActions) {
        byAction[item.action] = item._count._all;
      }

      const totalPages = Math.ceil(total / limit);

      return {
        logs,

        summary: {
          total: registered,
          recent24Hours,
          recent7Days,

          accountActions:
            byAction.USER_SUSPENDED +
            byAction.USER_REACTIVATED,

          vacancyActions:
            byAction.JOB_BLOCKED +
            byAction.JOB_RESTORED,

          reportActions:
            byAction.REPORT_INVESTIGATING +
            byAction.REPORT_RESOLVED +
            byAction.REPORT_DISMISSED,

          byAction,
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

export async function getAdminAuditLogById(id) {
  return prisma.adminAuditLog.findUnique({
    where: { id },

    select: {
      ...auditSelect,
      metadata: true,
    },
  });
}
