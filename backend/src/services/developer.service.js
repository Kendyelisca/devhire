import { prisma } from "../config/prisma.js";

const profileSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  developerProfile: {
    select: {
      id: true,
      headline: true,
      bio: true,
      location: true,
      portfolioUrl: true,
      githubUrl: true,
      linkedinUrl: true,
      yearsExperience: true,
      skills: true,
      createdAt: true,
      updatedAt: true,
    },
  },
};

export const getDeveloperProfile = (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
};

export const updateDeveloperProfile = async (userId, data) => {
  return prisma.developerProfile.update({
    where: { userId },
    data,
    select: {
      id: true,
      headline: true,
      bio: true,
      location: true,
      portfolioUrl: true,
      githubUrl: true,
      linkedinUrl: true,
      yearsExperience: true,
      skills: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};
