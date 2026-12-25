import { prisma } from "../config/prisma.js";

import {
  generateRefreshToken,
  hashRefreshToken,
  isValidRefreshToken,
  getSessionExpiration,
} from "../utils/sessionTokens.js";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerifiedAt: true,
  createdAt: true,
  sessionVersion: true,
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
  adminMfa: {
    select: {
      enabledAt: true,
    },
  },
};

function sessionError(message = "Invalid or expired session.") {
  const error = new Error(message);

  error.status = 401;
  error.statusCode = 401;

  return error;
}

async function lockUser(tx, userId) {
  await tx.$queryRaw`
    SELECT id
    FROM users
    WHERE id = ${userId}::uuid
    FOR UPDATE
  `;

  return tx.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });
}

async function lockSession(tx, sessionId) {
  await tx.$queryRaw`
    SELECT id
    FROM auth_sessions
    WHERE id = ${sessionId}::uuid
    FOR UPDATE
  `;

  return tx.authSession.findUnique({
    where: { id: sessionId },
  });
}

function isAuthorizedUser(
  user,
  sessionVersion,
  mfaVerified,
) {
  if (
    !user ||
    !user.isActive ||
    user.sessionVersion !== sessionVersion
  ) {
    return false;
  }

  if (
    !["DEVELOPER", "EMPLOYER", "ADMIN"].includes(
      user.role,
    )
  ) {
    return false;
  }

  if (user.role === "ADMIN") {
    return (
      mfaVerified === true &&
      Boolean(user.adminMfa?.enabledAt)
    );
  }

  return true;
}

function isActiveSession(session, now) {
  return Boolean(
    session &&
    !session.revokedAt &&
    session.expiresAt > now
  );
}

export async function createAuthSession(
  user,
  { mfaVerified = false } = {},
) {
  const refreshToken = generateRefreshToken();

  const tokenHash = hashRefreshToken(
    refreshToken,
  );

  return prisma.$transaction(async (tx) => {
    const currentUser = await lockUser(
      tx,
      user.id,
    );

    const now = new Date();

    if (
      !isAuthorizedUser(
        currentUser,
        user.sessionVersion,
        mfaVerified,
      )
    ) {
      throw sessionError();
    }

    const expiresAt = getSessionExpiration(now);

    const session = await tx.authSession.create({
      data: {
        userId: currentUser.id,
        sessionVersion: currentUser.sessionVersion,
        mfaVerified:
          currentUser.role === "ADMIN" &&
          mfaVerified === true,
        expiresAt,
        lastUsedAt: now,
        refreshTokens: {
          create: {
            tokenHash,
            expiresAt,
          },
        },
      },
    });

    return {
      session,
      refreshToken,
      user: currentUser,
    };
  });
}

export async function rotateRefreshToken(
  refreshToken,
) {
  if (!isValidRefreshToken(refreshToken)) {
    throw sessionError();
  }

  const tokenHash = hashRefreshToken(
    refreshToken,
  );

  const result = await prisma.$transaction(
    async (tx) => {
      const initialToken =
        await tx.sessionRefreshToken.findUnique({
          where: { tokenHash },
          select: {
            sessionId: true,
            session: {
              select: {
                userId: true,
              },
            },
          },
        });

      if (!initialToken) {
        return { error: true };
      }

      const user = await lockUser(
        tx,
        initialToken.session.userId,
      );

      const session = await lockSession(
        tx,
        initialToken.sessionId,
      );

      const now = new Date();

      const storedToken =
        await tx.sessionRefreshToken.findUnique({
          where: { tokenHash },
        });

      if (
        !storedToken ||
        !isActiveSession(session, now)
      ) {
        return { error: true };
      }

      if (
        !isAuthorizedUser(
          user,
          session.sessionVersion,
          session.mfaVerified,
        )
      ) {
        await tx.authSession.update({
          where: { id: session.id },
          data: { revokedAt: now },
        });

        return { error: true };
      }

      if (storedToken.consumedAt) {
        await tx.authSession.update({
          where: { id: session.id },
          data: { revokedAt: now },
        });

        return {
          error: true,
          reused: true,
          sessionId: session.id,
          userId: session.userId,
        };
      }

      if (storedToken.expiresAt <= now) {
        return { error: true };
      }

      const nextRefreshToken =
        generateRefreshToken();

      await tx.sessionRefreshToken.update({
        where: { id: storedToken.id },
        data: { consumedAt: now },
      });

      await tx.sessionRefreshToken.create({
        data: {
          sessionId: session.id,
          tokenHash: hashRefreshToken(
            nextRefreshToken,
          ),
          expiresAt: session.expiresAt,
        },
      });

      const updatedSession =
        await tx.authSession.update({
          where: { id: session.id },
          data: { lastUsedAt: now },
        });

      return {
        session: updatedSession,
        refreshToken: nextRefreshToken,
        user,
      };
    },
  );

  if (result.error) {
    const error = sessionError();

    if (result.reused) {
      error.code = "REFRESH_TOKEN_REUSED";
      error.sessionId = result.sessionId;
      error.userId = result.userId;
    }

    throw error;
  }

  return result;
}

export async function getActiveAuthSession(
  sessionId,
  userId,
) {
  if (
    typeof sessionId !== "string" ||
    typeof userId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      sessionId,
    ) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      userId,
    )
  ) {
    return null;
  }

  const session = await prisma.authSession.findFirst({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        select: userSelect,
      },
    },
  });

  if (
    !session ||
    !isAuthorizedUser(
      session.user,
      session.sessionVersion,
      session.mfaVerified,
    )
  ) {
    return null;
  }

  return session;
}

export async function revokeAuthSession(
  sessionId,
  userId,
) {
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);

    const session = await lockSession(
      tx,
      sessionId,
    );

    if (
      !session ||
      session.userId !== userId ||
      session.revokedAt
    ) {
      return false;
    }

    await tx.authSession.update({
      where: { id: sessionId },
      data: {
        revokedAt: new Date(),
      },
    });

    return true;
  });
}

export async function revokeSessionByRefreshToken(
  refreshToken,
) {
  if (!isValidRefreshToken(refreshToken)) {
    return false;
  }

  const token =
    await prisma.sessionRefreshToken.findUnique({
      where: {
        tokenHash: hashRefreshToken(
          refreshToken,
        ),
      },
      select: {
        sessionId: true,
        session: {
          select: {
            userId: true,
          },
        },
      },
    });

  if (!token) return false;

  await revokeAuthSession(
    token.sessionId,
    token.session.userId,
  );

  return token.sessionId;
}
