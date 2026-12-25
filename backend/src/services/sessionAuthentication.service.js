import {
  verifySessionAccessToken,
} from "../utils/sessionJwt.js";

import {
  getActiveAuthSession,
} from "./session.service.js";

function unauthorized() {
  const error = new Error(
    "Invalid or expired authentication session.",
  );

  error.status = 401;
  error.statusCode = 401;

  return error;
}

export async function authenticateSessionToken(
  accessToken,
) {
  let payload;

  try {
    payload = verifySessionAccessToken(
      accessToken,
    );
  } catch {
    throw unauthorized();
  }

  const session = await getActiveAuthSession(
    payload.sid,
    payload.sub,
  );

  if (
    !session ||
    session.sessionVersion !== payload.sv ||
    session.user.sessionVersion !== payload.sv ||
    session.user.role !== payload.role ||
    session.mfaVerified !== payload.mfa
  ) {
    throw unauthorized();
  }

  if (
    session.user.role === "ADMIN" &&
    (
      payload.mfa !== true ||
      session.mfaVerified !== true ||
      !session.user.adminMfa?.enabledAt
    )
  ) {
    throw unauthorized();
  }

  return {
    user: session.user,
    sessionId: session.id,
    sessionVersion: session.sessionVersion,
    mfaVerified: session.mfaVerified,
    expiresAt: session.expiresAt,
    accessExpiresAt: new Date(
      payload.exp * 1000,
    ),
  };
}
