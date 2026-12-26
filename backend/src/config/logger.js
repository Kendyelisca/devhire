import "dotenv/config";
import pino from "pino";

const environment =
  process.env.NODE_ENV || "development";

const level =
  process.env.LOG_LEVEL || "info";

const allowedLevels = new Set([
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
]);

if (!allowedLevels.has(level)) {
  throw new Error("Invalid LOG_LEVEL configuration.");
}

export const logger = pino({
  level,

  base: {
    service: "devhire-api",
    environment,
    pid: process.pid,
  },

  timestamp: pino.stdTimeFunctions.isoTime,

  formatters: {
    level(label) {
      return { level: label };
    },
  },

  redact: {
    paths: [
      "password",
      "passwordHash",
      "currentPassword",
      "newPassword",
      "token",
      "accessToken",
      "refreshToken",
      "authorization",
      "cookie",
      "secret",
      "secretAccessKey",
      "encryptedSecret",
      "recoveryCodes",
      "verificationCode",
      "challengeToken",
      "databaseUrl",
      "connectionString",
      "email",
      "headers",
      "body",
      "query",
      "req.headers",
      "req.body",
      "req.query",
      "req.url",
      "req.originalUrl",
      "res.headers",
      "*.password",
      "*.passwordHash",
      "*.token",
      "*.accessToken",
      "*.refreshToken",
      "*.secret",
      "*.email",
      "*.authorization",
      "*.cookie",
    ],

    censor: "[REDACTED]",
  },
});

export function safeErrorDetails(error) {
  const allowedNames = new Set([
    "Error",
    "TypeError",
    "RangeError",
    "SyntaxError",
    "AbortError",
    "TimeoutError",
    "MulterError",
    "PrismaClientKnownRequestError",
    "PrismaClientUnknownRequestError",
    "PrismaClientInitializationError",
    "PrismaClientValidationError",
  ]);

  const name = allowedNames.has(error?.name)
    ? error.name
    : "Error";

  const code =
    typeof error?.code === "string" &&
    /^(P\d{4}|E[A-Z0-9_]{2,30}|LIMIT_[A-Z_]+)$/.test(error.code)
      ? error.code
      : undefined;

  return {
    name,
    ...(code ? { code } : {}),
  };
}
