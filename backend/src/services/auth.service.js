import bcrypt from "bcrypt";
import { prisma } from "../config/prisma.js";

const SALT_ROUNDS = 12;

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerifiedAt: true,
  sessionVersion: true,
  createdAt: true,
  developerProfile: {
    select: { id: true },
  },
  employer: {
    select: {
      id: true,
      companyName: true,
    },
  },
};

export const registerDeveloper = async ({
  name,
  email,
  password,
  legalAcceptance,
}) => {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "DEVELOPER",
      legalAcceptances: {
        create: legalAcceptance,
      },
      developerProfile: {
        create: {},
      },
    },
    select: safeUserSelect,
  });
};

export const registerEmployer = async ({
  name,
  email,
  password,
  companyName,
  legalAcceptance,
}) => {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "EMPLOYER",
      legalAcceptances: {
        create: legalAcceptance,
      },
      employer: {
        create: {
          companyName,
        },
      },
    },
    select: safeUserSelect,
  });
};

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...safeUserSelect,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive) {
    throw Object.assign(new Error("Invalid email or password."), {
      status: 401,
    });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw Object.assign(new Error("Invalid email or password."), {
      status: 401,
    });
  }

  const { passwordHash, ...safeUser } = user;

  return safeUser;
};
