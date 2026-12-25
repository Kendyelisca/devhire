import { securityConfig } from "../config/security.js";

import {
  ACCESS_TOKEN_TTL_SECONDS,
  getRemainingSessionSeconds,
} from "./sessionTokens.js";

export const ACCESS_COOKIE_NAME =
  securityConfig.isProduction
    ? "__Host-devhire-access"
    : "devhire-access";

export const REFRESH_COOKIE_NAME =
  securityConfig.isProduction
    ? "__Host-devhire-refresh"
    : "devhire-refresh";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: securityConfig.isProduction,
    sameSite: "strict",
    path: "/",
  };
}

export function setAuthCookies(
  res,
  {
    accessToken,
    refreshToken,
    expiresAt,
  },
) {
  const remainingSeconds =
    getRemainingSessionSeconds(expiresAt);

  if (
    !accessToken ||
    !refreshToken ||
    remainingSeconds <= 0
  ) {
    throw new Error(
      "Cannot issue cookies for an invalid session.",
    );
  }

  res.cookie(
    ACCESS_COOKIE_NAME,
    accessToken,
    {
      ...cookieOptions(),
      maxAge:
        Math.min(
          ACCESS_TOKEN_TTL_SECONDS,
          remainingSeconds,
        ) * 1000,
    },
  );

  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    {
      ...cookieOptions(),
      maxAge: remainingSeconds * 1000,
    },
  );

  res.set(
    "Cache-Control",
    "private, no-store",
  );
}

export function clearAuthCookies(res) {
  res.clearCookie(
    ACCESS_COOKIE_NAME,
    cookieOptions(),
  );

  res.clearCookie(
    REFRESH_COOKIE_NAME,
    cookieOptions(),
  );

  res.set(
    "Cache-Control",
    "private, no-store",
  );
}

export function readAccessCookie(req) {
  return req.cookies?.[ACCESS_COOKIE_NAME] || null;
}

export function readRefreshCookie(req) {
  return req.cookies?.[REFRESH_COOKIE_NAME] || null;
}
