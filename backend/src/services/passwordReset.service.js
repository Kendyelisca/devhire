import bcrypt from "bcrypt";

import { prisma } from "../config/prisma.js";

import {
  AUTH_TOKEN_TYPES,
  hashAuthToken,
  isValidAuthToken,
} from "../utils/authToken.js";

const TOKEN_TYPE = AUTH_TOKEN_TYPES.PASSWORD_RESET;

const SALT_ROUNDS = 12;

function invalidTokenError() {
  return Object.assign(
    new Error(
      "This password reset link is invalid or has expired.",
    ),
    { status: 400 },
  );
}

export async function resetUserPassword({
  token,
  password,
}) {
  if (!isValidAuthToken(token)) {
    throw invalidTokenError();
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw Object.assign(
      new Error("Invalid password."),
      { status: 400 },
    );
  }

  const tokenHash = hashAuthToken(token);

  // Reject invalid tokens before performing expensive hashing.
  const candidate = await prisma.authToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      type: true,
      email: true,
      expiresAt: true,
      consumedAt: true,
    },
  });

  if (
    !candidate ||
    candidate.type !== TOKEN_TYPE ||
    candidate.consumedAt ||
    candidate.expiresAt <= new Date()
  ) {
    throw invalidTokenError();
  }

  const passwordHash = await bcrypt.hash(
    password,
    SALT_ROUNDS,
  );

  return prisma.$transaction(async (tx) => {
    // Serialize password changes and token issuance.
    await tx.$queryRaw`
      SELECT "id"
      FROM "users"
      WHERE "id" = ${candidate.userId}::uuid
      FOR UPDATE
    `;

    const now = new Date();

    const user = await tx.user.findUnique({
      where: { id: candidate.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.email !== candidate.email ||
      !["DEVELOPER", "EMPLOYER"].includes(user.role)
    ) {
      throw invalidTokenError();
    }

    const consumed = await tx.authToken.updateMany({
      where: {
        id: candidate.id,
        tokenHash,
        userId: user.id,
        type: TOKEN_TYPE,
        email: user.email,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        consumedAt: now,
      },
    });

    if (consumed.count !== 1) {
      throw invalidTokenError();
    }

    const updated = await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        sessionVersion: {
          increment: 1,
        },
      },
      select: {
        id: true,
        sessionVersion: true,
      },
    });

    // Invalidate all outstanding authentication links.
    await tx.authToken.updateMany({
      where: {
        userId: user.id,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });

    return {
      success: true,
      userId: updated.id,
      sessionVersion: updated.sessionVersion,
    };
  });
}
