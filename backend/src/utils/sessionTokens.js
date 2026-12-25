import {
  randomBytes,
  createHash,
} from "node:crypto";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

export const SESSION_TTL_SECONDS =
  7 * 24 * 60 * 60;

export const SESSION_TTL_MS =
  SESSION_TTL_SECONDS * 1000;

export function generateRefreshToken() {
  return randomBytes(32).toString("base64url");
}

export function isValidRefreshToken(token) {
  return (
    typeof token === "string" &&
    /^[A-Za-z0-9_-]{43}$/.test(token)
  );
}

export function hashRefreshToken(token) {
  if (!isValidRefreshToken(token)) {
    throw new Error("Invalid refresh token format.");
  }

  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function getSessionExpiration(
  now = new Date(),
) {
  return new Date(
    now.getTime() + SESSION_TTL_MS,
  );
}

export function getRemainingSessionSeconds(
  expiresAt,
  now = new Date(),
) {
  return Math.max(
    0,
    Math.floor(
      (new Date(expiresAt).getTime() -
        now.getTime()) / 1000,
    ),
  );
}
