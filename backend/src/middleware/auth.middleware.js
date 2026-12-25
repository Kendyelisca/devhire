import {
  verifyToken,
  hasValidSessionVersion,
} from "../utils/jwt.js";
import { prisma } from "../config/prisma.js";

export const authenticate = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  const token = authorization.slice(7);

  try {
    const payload = verifyToken(token);

    if (typeof payload === "string" || !payload.sub) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        emailVerifiedAt: true,
        createdAt: true,
        sessionVersion: true,
        adminMfa: {
          select: {
            enabledAt: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Account not found or inactive.",
      });
    }

    if (
      !hasValidSessionVersion(
        payload,
        user.sessionVersion,
      )
    ) {
      return res.status(401).json({
        message: "Your session has expired. Please sign in again.",
      });
    }

    if (
      user.role === "ADMIN" &&
      (
        payload.role !== "ADMIN" ||
        payload.mfa !== true ||
        !user.adminMfa?.enabledAt
      )
    ) {
      return res.status(401).json({
        message: "Administrator MFA verification required. Please sign in again.",
      });
    }

    const {
      sessionVersion,
      adminMfa,
      ...publicUser
    } = user;

    if (user.role === "ADMIN") {
      publicUser.mfaEnabled = Boolean(
        adminMfa?.enabledAt,
      );
    }

    req.user = publicUser;

    next();
  } catch (error) {
    if (
      ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
        error.name,
      )
    ) {
      return res.status(401).json({
        message: "Invalid or expired authentication token.",
      });
    }

    next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
