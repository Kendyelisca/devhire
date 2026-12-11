import { prisma } from "../config/prisma.js";

const profileSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  employer: {
    select: {
      id: true,
      companyName: true,
      description: true,
      website: true,
      logoUrl: true,
      location: true,
      createdAt: true,
      updatedAt: true,
    },
  },
};

export const getEmployerProfile = (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
};

export const updateEmployerProfile = async (userId, data) => {
  return prisma.employer.update({
    where: { userId },
    data,
    select: {
      id: true,
      companyName: true,
      description: true,
      website: true,
      logoUrl: true,
      location: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};
