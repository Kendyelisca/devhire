import { logger } from "../config/logger.js";
import { recordSecurityEvent } from "../config/metrics.js";
import {
  rotateRefreshToken,
  revokeSessionByRefreshToken,
  revokeAuthSession,
} from "../services/session.service.js";

import {
  authenticateSessionToken,
} from "../services/sessionAuthentication.service.js";

import {
  readAccessCookie,
  readRefreshCookie,
  clearAuthCookies,
} from "../utils/authCookies.js";

import {
  sendSessionResponse,
} from "../utils/sessionResponse.js";

import {
  revokeSocketSession,
} from "../realtime/socket.js";

export async function refreshSession(
  req,
  res,
  next,
) {
  res.set("Cache-Control", "private, no-store");

  const refreshToken = readRefreshCookie(req);

  if (!refreshToken) {
    clearAuthCookies(res);

    return res.status(401).json({
      message: "Your session has expired. Please sign in again.",
    });
  }

  try {
    const result = await rotateRefreshToken(
      refreshToken,
    );

    return sendSessionResponse(res, result);
  } catch (error) {
    if (error.status === 401) {
      clearAuthCookies(res);

      if (error.code === "REFRESH_TOKEN_REUSED") {
        revokeSocketSession(error.sessionId);

        recordSecurityEvent("refresh_token_reuse");

        (req.log || logger).warn(
          {
            event: "security.refresh_token.reused",
          },
          "Refresh token reuse detected",
        );
      }

      return res.status(401).json({
        message: "Your session has expired. Please sign in again.",
      });
    }

    return next(error);
  }
}

export async function logoutSession(
  req,
  res,
  next,
) {
  res.set("Cache-Control", "private, no-store");

  try {
    const refreshToken = readRefreshCookie(req);
    const accessToken = readAccessCookie(req);

    if (refreshToken) {
      const sessionId =
        await revokeSessionByRefreshToken(
          refreshToken,
        );

      if (sessionId) {
        revokeSocketSession(sessionId);
      }
    }

    if (accessToken) {
      let authentication;

      try {
        authentication =
          await authenticateSessionToken(
            accessToken,
          );
      } catch (error) {
        if (error.status !== 401) {
          throw error;
        }
      }

      if (authentication) {
        await revokeAuthSession(
          authentication.sessionId,
          authentication.user.id,
        );

        revokeSocketSession(
          authentication.sessionId,
        );
      }
    }

    clearAuthCookies(res);

    return res.status(200).json({
      message: "Signed out successfully.",
      authenticated: false,
    });
  } catch (error) {
    return next(error);
  }
}
