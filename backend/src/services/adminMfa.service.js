import {
  generateSecret,
  generateURI,
  verify,
} from "otplib";

import QRCode from "qrcode";

import { prisma } from "../config/prisma.js";

import {
  validateMfaEncryptionKey,
  encryptMfaSecret,
  decryptMfaSecret,
  generateChallengeToken,
  hashChallengeToken,
  generateRecoveryCodes,
  hashRecoveryCode,
  normalizeRecoveryCode,
} from "../utils/mfaCrypto.js";

const CHALLENGE_TTL = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const ACCOUNT_WINDOW = 15 * 60 * 1000;
const MAX_ACCOUNT_ATTEMPTS = 10;

const adminSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerifiedAt: true,
  createdAt: true,
  sessionVersion: true,
};

function authError(message, status = 401) {
  return Object.assign(new Error(message), {
    status,
  });
}

async function lockAccount(tx, userId) {
  await tx.$queryRaw`
    SELECT id
    FROM users
    WHERE id = ${userId}::uuid
    FOR UPDATE
  `;

  return tx.user.findUnique({
    where: { id: userId },
    select: adminSelect,
  });
}

function isValidAdmin(user, sessionVersion) {
  return (
    user?.role === "ADMIN" &&
    user.isActive &&
    user.sessionVersion === sessionVersion
  );
}

async function accountAttemptLimitReached(tx, userId) {
  const since = new Date(
    Date.now() - ACCOUNT_WINDOW,
  );

  const result = await tx.adminMfaChallenge.aggregate({
    where: {
      userId,
      createdAt: {
        gte: since,
      },
    },
    _sum: {
      attempts: true,
    },
  });

  return (
    (result._sum.attempts || 0) >= MAX_ACCOUNT_ATTEMPTS
  );
}

export async function createAdminMfaChallenge(user) {
  validateMfaEncryptionKey();

  const challengeToken = generateChallengeToken();

  const result = await prisma.$transaction(async (tx) => {
    const admin = await lockAccount(tx, user.id);

    if (!isValidAdmin(admin, user.sessionVersion)) {
      throw authError("Invalid administrator session.");
    }

    if (
      await accountAttemptLimitReached(tx, admin.id)
    ) {
      throw authError(
        "Too many verification attempts. Try again later.",
        429,
      );
    }

    const now = new Date();

    const existingMfa = await tx.adminMfa.findUnique({
      where: {
        userId: admin.id,
      },
    });

    const enrollmentRequired = !existingMfa?.enabledAt;

    const purpose = enrollmentRequired
      ? "ENROLLMENT"
      : "LOGIN";

    let secret = null;

    if (enrollmentRequired) {
      secret = generateSecret();

      const encryptedSecret = encryptMfaSecret(
        secret,
        admin.id,
      );

      await tx.adminMfa.upsert({
        where: {
          userId: admin.id,
        },
        create: {
          userId: admin.id,
          encryptedSecret,
        },
        update: {
          encryptedSecret,
          lastUsedStep: null,
        },
      });
    }

    // Only the latest challenge remains usable.
    await tx.adminMfaChallenge.updateMany({
      where: {
        userId: admin.id,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });

    // Preserve recent attempts for account-level throttling.
    await tx.adminMfaChallenge.deleteMany({
      where: {
        userId: admin.id,
        createdAt: {
          lt: new Date(
            now.getTime() - 24 * 60 * 60 * 1000,
          ),
        },
        expiresAt: {
          lt: now,
        },
      },
    });

    const expiresAt = new Date(
      now.getTime() + CHALLENGE_TTL,
    );

    await tx.adminMfaChallenge.create({
      data: {
        userId: admin.id,
        tokenHash: hashChallengeToken(challengeToken),
        purpose,
        sessionVersion: admin.sessionVersion,
        expiresAt,
      },
    });

    return {
      enrollmentRequired,
      secret,
      email: admin.email,
      expiresAt,
    };
  });

  const response = {
    mfaRequired: true,
    enrollmentRequired: result.enrollmentRequired,
    challengeToken,
    expiresAt: result.expiresAt.toISOString(),
  };

  if (result.enrollmentRequired) {
    const uri = generateURI({
      issuer: "DevHire",
      label: result.email,
      secret: result.secret,
    });

    response.enrollment = {
      secret: result.secret,
      qrCode: await QRCode.toDataURL(uri, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: "M",
      }),
    };
  }

  return response;
}

export async function verifyAdminMfaChallenge({
  challengeToken,
  code,
  method = "totp",
}) {
  validateMfaEncryptionKey();

  const tokenHash = hashChallengeToken(
    challengeToken,
  );

  const initial = await prisma.adminMfaChallenge.findUnique({
    where: {
      tokenHash,
    },
    select: {
      userId: true,
    },
  });

  if (!initial) {
    throw authError(
      "Invalid or expired verification challenge.",
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    // Serialize enrollment and verification per administrator.
    const admin = await lockAccount(
      tx,
      initial.userId,
    );

    const challenge = await tx.adminMfaChallenge.findUnique({
      where: {
        tokenHash,
      },
    });

    const now = new Date();

    if (
      !challenge ||
      challenge.consumedAt ||
      challenge.expiresAt <= now ||
      challenge.attempts >= MAX_ATTEMPTS ||
      !isValidAdmin(
        admin,
        challenge.sessionVersion,
      )
    ) {
      return {
        error: "Invalid or expired verification challenge.",
        status: 401,
      };
    }

    if (
      await accountAttemptLimitReached(tx, admin.id)
    ) {
      return {
        error: "Too many verification attempts. Try again later.",
        status: 429,
      };
    }

    const mfa = await tx.adminMfa.findUnique({
      where: {
        userId: admin.id,
      },
    });

    const enrolling = challenge.purpose === "ENROLLMENT";

    if (
      !mfa ||
      (enrolling && mfa.enabledAt) ||
      (!enrolling && !mfa.enabledAt)
    ) {
      return {
        error: "Invalid verification state. Sign in again.",
        status: 401,
      };
    }

    let accepted = false;
    let acceptedStep = null;

    if (
      method === "totp" &&
      /^\d{6}$/.test(code)
    ) {
      const secret = decryptMfaSecret(
        mfa.encryptedSecret,
        admin.id,
      );

      const verification = await verify({
        secret,
        token: code,
      });

      if (
        verification.valid &&
        Number.isSafeInteger(verification.timeStep)
      ) {
        const step = BigInt(verification.timeStep);

        if (
          mfa.lastUsedStep === null ||
          step > mfa.lastUsedStep
        ) {
          accepted = true;
          acceptedStep = step;
        }
      }
    }

    if (
      method === "recovery" &&
      !enrolling &&
      /^[A-F0-9]{32}$/.test(
        normalizeRecoveryCode(code),
      )
    ) {
      const recovery = await tx.adminMfaRecoveryCode.updateMany({
        where: {
          userId: admin.id,
          codeHash: hashRecoveryCode(
            code,
            admin.id,
          ),
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      accepted = recovery.count === 1;
    }

    if (!accepted) {
      const attempts = challenge.attempts + 1;

      await tx.adminMfaChallenge.update({
        where: {
          id: challenge.id,
        },
        data: {
          attempts,
          ...(attempts >= MAX_ATTEMPTS
            ? { consumedAt: now }
            : {}),
        },
      });

      // Return instead of throwing so failed attempts
      // are committed rather than rolled back.
      return {
        error: attempts >= MAX_ATTEMPTS
          ? "Verification attempt limit reached. Sign in again."
          : "Invalid or previously used verification code.",
        status: 401,
      };
    }

    let recoveryCodes = null;
    let authenticatedAdmin = admin;

    if (enrolling) {
      recoveryCodes = generateRecoveryCodes();

      await tx.adminMfaRecoveryCode.deleteMany({
        where: {
          userId: admin.id,
        },
      });

      await tx.adminMfaRecoveryCode.createMany({
        data: recoveryCodes.map((recoveryCode) => ({
          userId: admin.id,
          codeHash: hashRecoveryCode(
            recoveryCode,
            admin.id,
          ),
        })),
      });

      await tx.adminMfa.update({
        where: {
          userId: admin.id,
        },
        data: {
          enabledAt: now,
          lastUsedStep: acceptedStep,
        },
      });

      // Revoke all pre-enrollment access tokens.
      authenticatedAdmin = await tx.user.update({
        where: {
          id: admin.id,
        },
        data: {
          sessionVersion: {
            increment: 1,
          },
        },
        select: adminSelect,
      });
    } else if (acceptedStep !== null) {
      await tx.adminMfa.update({
        where: {
          userId: admin.id,
        },
        data: {
          lastUsedStep: acceptedStep,
        },
      });
    }

    await tx.adminMfaChallenge.updateMany({
      where: {
        userId: admin.id,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });

    return {
      user: authenticatedAdmin,
      recoveryCodes,
      enrolled: enrolling,
    };
  });

  if (result.error) {
    throw authError(
      result.error,
      result.status,
    );
  }

  return result;
}
