import { logger, safeErrorDetails } from "../config/logger.js";
import { prisma } from "../config/prisma.js";

import {
  AUTH_TOKEN_TYPES,
  createAuthToken,
} from "../utils/authToken.js";

import {
  sendPasswordResetEmail,
} from "./email.service.js";

const TOKEN_TYPE = AUTH_TOKEN_TYPES.PASSWORD_RESET;

const REQUEST_COOLDOWN_MS = 60 * 1000;

export async function requestPasswordReset(email) {
  const generated = createAuthToken(TOKEN_TYPE);

  const account = await prisma.$transaction(
    async (tx) => {
      const existing = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (!existing) {
        return null;
      }

      // Serialize recovery requests for this account.
      await tx.$queryRaw`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${existing.id}::uuid
        FOR UPDATE
      `;

      const user = await tx.user.findUnique({
        where: { id: existing.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      if (
        !user ||
        !user.isActive ||
        user.email !== email ||
        !["DEVELOPER", "EMPLOYER"].includes(user.role)
      ) {
        return null;
      }

      const now = new Date();

      const recentToken = await tx.authToken.findFirst({
        where: {
          userId: user.id,
          type: TOKEN_TYPE,
          createdAt: {
            gt: new Date(
              now.getTime() - REQUEST_COOLDOWN_MS,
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
          userId: user.id,
          type: TOKEN_TYPE,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      await tx.authToken.create({
        data: {
          userId: user.id,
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
    return;
  }

  try {
    await sendPasswordResetEmail({
      email: account.email,
      name: account.name,
      token: generated.token,
    });
  } catch {
    await prisma.authToken.updateMany({
      where: {
        tokenHash: generated.tokenHash,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    // Never log the token or email contents.
    logger.error({ event: "auth.password_recovery_email.failed" }, "Password recovery email delivery failed");
  }
}
