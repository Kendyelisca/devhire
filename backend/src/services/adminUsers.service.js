import { prisma } from "../config/prisma.js";

const adminUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerifiedAt: true,
  createdAt: true,

  developerProfile: {
    select: {
      id: true,
    },
  },

  employer: {
    select: {
      id: true,
      companyName: true,
    },
  },
};

export async function getAdminUsers({
  search = "",
  role,
  status,
  verification,
  page = 1,
  limit = 20,
}) {
  const where = {};

  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        email: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  if (role) {
    where.role = role;
  }

  if (status === "active") {
    where.isActive = true;
  }

  if (status === "suspended") {
    where.isActive = false;
  }

  if (verification === "verified") {
    where.emailVerifiedAt = { not: null };
  }

  if (verification === "unverified") {
    where.emailVerifiedAt = null;
  }

  const [users, total] = await prisma.$transaction(
    [
      prisma.user.findMany({
        where,
        select: adminUserSelect,
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.user.count({ where }),
    ],
    {
      isolationLevel: "RepeatableRead",
    },
  );

  const totalPages = Math.ceil(total / limit);

  return {
    users,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getAdminUserById(id) {
  return prisma.user.findUnique({
    where: { id },

    select: {
      ...adminUserSelect,

      _count: {
        select: {
          applications: true,
          savedJobs: true,
        },
      },
    },
  });
}
