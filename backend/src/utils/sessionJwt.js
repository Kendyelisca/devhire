import "dotenv/config";
import jwt from "jsonwebtoken";

import {
  ACCESS_TOKEN_TTL_SECONDS,
  getRemainingSessionSeconds,
} from "./sessionTokens.js";

const ISSUER = "devhire-api";
const AUDIENCE = "devhire-session";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required.");
  }

  return process.env.JWT_SECRET;
}

export function generateSessionAccessToken(
  user,
  session,
) {
  if (
    !UUID_PATTERN.test(user?.id || "") ||
    !UUID_PATTERN.test(session?.id || "") ||
    session.userId !== user.id ||
    session.revokedAt ||
    user.isActive !== true ||
    !Number.isSafeInteger(user.sessionVersion) ||
    user.sessionVersion < 0 ||
    session.sessionVersion !== user.sessionVersion ||
    !["DEVELOPER", "EMPLOYER", "ADMIN"].includes(
      user.role,
    )
  ) {
    throw new Error("Invalid authenticated session.");
  }

  if (
    user.role === "ADMIN" &&
    (
      session.mfaVerified !== true ||
      !user.adminMfa?.enabledAt
    )
  ) {
    throw new Error(
      "Administrator MFA verification required.",
    );
  }

  const expiresIn = Math.min(
    ACCESS_TOKEN_TTL_SECONDS,
    getRemainingSessionSeconds(session.expiresAt),
  );

  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error("Session has expired.");
  }

  return jwt.sign(
    {
      sid: session.id,
      role: user.role,
      sv: user.sessionVersion,
      mfa:
        user.role === "ADMIN" &&
        session.mfaVerified === true,
      type: "session_access",
    },
    getSecret(),
    {
      algorithm: "HS256",
      subject: user.id,
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn,
    },
  );
}

export function verifySessionAccessToken(token) {
  if (
    typeof token !== "string" ||
    !token ||
    token.length > 4096
  ) {
    throw new Error("Invalid access token.");
  }

  const payload = jwt.verify(
    token,
    getSecret(),
    {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    },
  );

  if (
    !payload ||
    typeof payload !== "object" ||
    payload.type !== "session_access" ||
    !UUID_PATTERN.test(payload.sub || "") ||
    !UUID_PATTERN.test(payload.sid || "") ||
    !Number.isSafeInteger(payload.sv) ||
    payload.sv < 0 ||
    !Number.isSafeInteger(payload.exp) ||
    !["DEVELOPER", "EMPLOYER", "ADMIN"].includes(
      payload.role,
    ) ||
    typeof payload.mfa !== "boolean" ||
    (
      payload.role === "ADMIN" &&
      payload.mfa !== true
    )
  ) {
    throw new Error("Invalid session token claims.");
  }

  return payload;
}
