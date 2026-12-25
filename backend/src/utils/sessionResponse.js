import {
  generateSessionAccessToken,
} from "./sessionJwt.js";

import {
  setAuthCookies,
} from "./authCookies.js";

import {
  ACCESS_TOKEN_TTL_SECONDS,
  getRemainingSessionSeconds,
} from "./sessionTokens.js";

export function sendSessionResponse(
  res,
  result,
  {
    status = 200,
    recoveryCodes,
    enrolled = false,
  } = {},
) {
  const {
    session,
    refreshToken,
    user,
  } = result;

  const accessToken =
    generateSessionAccessToken(user, session);

  setAuthCookies(res, {
    accessToken,
    refreshToken,
    expiresAt: session.expiresAt,
  });

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
    developerProfile: user.developerProfile || null,
    employer: user.employer || null,
    ...(user.role === "ADMIN"
      ? {
          mfaEnabled: Boolean(
            user.adminMfa?.enabledAt,
          ),
        }
      : {}),
  };

  return res.status(status).json({
    user: safeUser,
    authenticated: true,
    sessionId: session.id,
    sessionExpiresAt:
      session.expiresAt.toISOString(),
    expiresIn: Math.min(
      ACCESS_TOKEN_TTL_SECONDS,
      getRemainingSessionSeconds(
        session.expiresAt,
      ),
    ),
    ...(user.role === "ADMIN"
      ? {
          mfaVerified:
            session.mfaVerified === true,
          enrolled,
        }
      : {}),
    ...(enrolled &&
        Array.isArray(recoveryCodes)
      ? { recoveryCodes }
      : {}),
  });
}
