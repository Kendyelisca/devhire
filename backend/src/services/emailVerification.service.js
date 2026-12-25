import { prisma } from "../config/prisma.js";

import {
  AUTH_TOKEN_TYPES,
  createAuthToken,
  hashAuthToken,
  isValidAuthToken,
} from "../utils/authToken.js";

import {
  sendVerificationEmail,
} from "./email.service.js";

const TOKEN_TYPE =
  AUTH_TOKEN_TYPES.EMAIL_VERIFICATION;

const RESEND_COOLDOWN_MS = 60 * 1000;

function invalidTokenError() {
  return Object.assign(
    new Error(
      "This verification link is invalid or has expired.",
    ),
    { status: 400 },
  );
}

export async function issueEmailVerification(userId) {
  const generated = createAuthToken(TOKEN_TYPE);

  const account = await prisma.$transaction(
    async (tx) => {
      // Serialize token issuance for this account.
      await tx.$queryRaw`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${userId}::uuid
        FOR UPDATE
      `;

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          emailVerifiedAt: true,
        },
      });

      if (!user || !user.isActive) {
        return null;
      }

      if (user.emailVerifiedAt) {
        return null;
      }

      const now = new Date();

      const recentToken = await tx.authToken.findFirst({
        where: {
          userId,
          type: TOKEN_TYPE,
          createdAt: {
            gt: new Date(
              now.getTime() - RESEND_COOLDOWN_MS,
            ),
          },
        },
        select: { id: true },
      });

      if (recentToken) {
        return null;
      }

      await tx.authToken.updateMany({
        where: {
          userId,
          type: TOKEN_TYPE,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      await tx.authToken.create({
        data: {
          userId,
          type: TOKEN_TYPE,
          email: user.email,
          tokenHash: generated.tokenHash,
          expiresAt: generated.expiresAt,
        },
      });

      return user;
    },
  );

  if (!account) {
    return { issued: false };
  }

  try {
    const delivery = await sendVerificationEmail({
      email: account.email,
      name: account.name,
      token: generated.token,
    });

    return {
      issued: true,
      delivered: delivery.delivered,
      mode: delivery.mode,
    };
  } catch {
    // Invalidate a token whose delivery failed.
    await prisma.authToken.updateMany({
      where: {
        tokenHash: generated.tokenHash,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    throw Object.assign(
      new Error("Verification email delivery unavailable."),
      { status: 503 },
    );
  }
}

export async function verifyEmailToken(token) {
  if (!isValidAuthToken(token)) {
    throw invalidTokenError();
  }

  const tokenHash = hashAuthToken(token);

  return prisma.$transaction(async (tx) => {
    const record = await tx.authToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        type: true,
        email: true,
      },
    });

    if (!record || record.type !== TOKEN_TYPE) {
      throw invalidTokenError();
    }

    // Use the same account lock as token issuance.
    await tx.$queryRaw`
      SELECT "id"
      FROM "users"
      WHERE "id" = ${record.userId}::uuid
      FOR UPDATE
    `;

    const now = new Date();

    const user = await tx.user.findUnique({
      where: { id: record.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        emailVerifiedAt: true,
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.email !== record.email
    ) {
      throw invalidTokenError();
    }

    const consumed = await tx.authToken.updateMany({
      where: {
        id: record.id,
        type: TOKEN_TYPE,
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

    const verifiedAt =
      user.emailVerifiedAt || now;

    if (!user.emailVerifiedAt) {
      await tx.user.update({
        where: { id: user.id },
        data: {
          emailVerifiedAt: verifiedAt,
        },
      });
    }

    await tx.authToken.updateMany({
      where: {
        userId: user.id,
        type: TOKEN_TYPE,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });

    return {
      success: true,
      emailVerifiedAt: verifiedAt,
    };
  });
}
