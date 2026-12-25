import {
  readAccessCookie,
} from "../utils/authCookies.js";

import {
  authenticateSessionToken,
} from "../services/sessionAuthentication.service.js";

export const authenticate = async (
  req,
  res,
  next,
) => {
  res.set("Cache-Control", "private, no-store");

  const accessToken = readAccessCookie(req);

  if (!accessToken) {
    return res.status(401).json({
      code: "AUTH_REQUIRED",
      message: "Authentication required.",
    });
  }

  try {
    const authentication =
      await authenticateSessionToken(
        accessToken,
      );

    const {
      sessionVersion,
      adminMfa,
      ...publicUser
    } = authentication.user;

    if (publicUser.role === "ADMIN") {
      publicUser.mfaEnabled = Boolean(
        adminMfa?.enabledAt,
      );
    }

    req.user = publicUser;

    req.auth = {
      sessionId: authentication.sessionId,
      sessionVersion:
        authentication.sessionVersion,
      mfaVerified:
        authentication.mfaVerified,
      expiresAt:
        authentication.expiresAt,
    };

    return next();
  } catch (error) {
    if (error.status === 401) {
      return res.status(401).json({
        code: "AUTH_REQUIRED",
        message: "Invalid or expired authentication session.",
      });
    }

    return next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (
      !req.user ||
      !roles.includes(req.user.role)
    ) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }

    return next();
  };
};
