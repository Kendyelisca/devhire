import {
  randomBytes,
  createHash,
} from "node:crypto";

export const AUTH_TOKEN_TYPES = Object.freeze({
  EMAIL_VERIFICATION: "EMAIL_VERIFICATION",
  PASSWORD_RESET: "PASSWORD_RESET",
});

const TOKEN_TTL_MS = Object.freeze({
  EMAIL_VERIFICATION: 24 * 60 * 60 * 1000,
  PASSWORD_RESET: 30 * 60 * 1000,
});

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export function isValidAuthToken(token) {
  return (
    typeof token === "string" &&
    token.length === 64 &&
    TOKEN_PATTERN.test(token)
  );
}

export function hashAuthToken(token) {
  if (!isValidAuthToken(token)) {
    throw new Error("Invalid authentication token.");
  }

  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function createAuthToken(type) {
  if (!Object.hasOwn(TOKEN_TTL_MS, type)) {
    throw new Error("Unsupported authentication token type.");
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashAuthToken(token);

  const expiresAt = new Date(
    Date.now() + TOKEN_TTL_MS[type],
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
}
