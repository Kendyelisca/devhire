import { prisma } from "../config/prisma.js";

function serviceError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function updateAccountStatus({
  actorId,
  targetUserId,
  isActive,
  reason,
}) {
  if (actorId === targetUserId) {
    throw serviceError(
      403,
      "You cannot modify your own account status.",
    );
  }

  if (
    typeof isActive !== "boolean" ||
    typeof reason !== "string" ||
    reason.trim().length < 5 ||
    reason.trim().length > 500
  ) {
    throw serviceError(
      400,
      "Invalid account status request.",
    );
  }

  const normalizedReason = reason.trim();

  return prisma.$transaction(async (tx) => {
    const lockIds = [
      actorId,
      targetUserId,
    ].sort();

    for (const id of lockIds) {
      await tx.$queryRaw`
        SELECT "id"
        FROM "users"
        WHERE "id" = ${id}::uuid
        FOR UPDATE
      `;
    }

    const actor = await tx.user.findUnique({
      where: { id: actorId },

      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !actor ||
      !actor.isActive ||
      actor.role !== "ADMIN"
    ) {
      throw serviceError(
        403,
        "Administrative access denied.",
      );
    }

    const target = await tx.user.findUnique({
      where: { id: targetUserId },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        sessionVersion: true,
      },
    });

    if (!target) {
      throw serviceError(
        404,
        "User not found.",
      );
    }

    if (
      !["DEVELOPER", "EMPLOYER"].includes(
        target.role,
      )
    ) {
      throw serviceError(
        403,
        "Administrator accounts cannot be modified.",
      );
    }

    if (target.isActive === isActive) {
      throw serviceError(
        409,
        isActive
          ? "This account is already enabled."
          : "This account is already suspended.",
      );
    }

    const now = new Date();

    const updatedUser = await tx.user.update({
      where: { id: target.id },

      data: {
        isActive,

        sessionVersion: {
          increment: 1,
        },
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        emailVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.authToken.updateMany({
      where: {
        userId: target.id,
        consumedAt: null,
      },

      data: {
        consumedAt: now,
      },
    });

    const auditLog = await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorName: actor.name,

        action: isActive
          ? "USER_REACTIVATED"
          : "USER_SUSPENDED",

        targetType: "USER",
        targetId: target.id,

        reason: normalizedReason,

        metadata: {
          previousIsActive: target.isActive,
          currentIsActive: isActive,
          targetRole: target.role,
          previousSessionVersion:
            target.sessionVersion,
          currentSessionVersion:
            target.sessionVersion + 1,
        },
      },

      select: {
        id: true,
        action: true,
        createdAt: true,
      },
    });

    return {
      user: updatedUser,
      auditLog,
    };
  });
}
