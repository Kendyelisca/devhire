import { recordSecurityEvent } from "../config/metrics.js";
import { logger, safeErrorDetails } from "../config/logger.js";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";

import {
  securityConfig,
  isAllowedOrigin,
} from "../config/security.js";

export const securityHeaders = helmet({
  strictTransportSecurity: securityConfig.isProduction
    ? {
        maxAge: 31536000,
        includeSubDomains: false,
      }
    : false,

  crossOriginResourcePolicy: {
    policy: "cross-origin",
  },
});

export function validateRequestOrigin(req, res, next) {
  if (!isAllowedOrigin(req.headers.origin)) {
    recordSecurityEvent("origin_rejected");

    (req.log || logger).warn(
      {
        event: "security.origin.rejected",
      },
      "Request origin rejected",
    );

    return res.status(403).json({
      message: "Request origin is not allowed.",
    });
  }

  next();
}

export const apiCors = cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },

  methods: [
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Idempotency-Key",
    "X-DevHire-Request",
  ],

  exposedHeaders: [
    "RateLimit",
    "RateLimit-Policy",
    "Retry-After",
    "Content-Disposition",
    "X-Request-ID",
  ],

  credentials: true,
  maxAge: 600,
  optionsSuccessStatus: 204,
});

function createLimiter({
  windowMs,
  limit,
  message,
  skipSuccessfulRequests = false,
}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,

    handler(req, res) {
      return res.status(429).json({
        message,
      });
    },
  });
}

export const globalApiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: "Too many requests. Please try again later.",
});

export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again later.",
});

export const registrationLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: "Too many registration attempts. Please try again later.",
});

export function notFoundHandler(req, res) {
  return res.status(404).json({
    message: "The requested resource was not found.",
  });
}

export function apiErrorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large.",
    });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  if (error.name === "MulterError") {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";

    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge
        ? "Uploaded file exceeds the allowed size."
        : "Invalid file upload.",
    });
  }

  const candidate = error.statusCode || error.status;

  const status =
    Number.isInteger(candidate) &&
    candidate >= 400 &&
    candidate <= 599
      ? candidate
      : 500;

  const messages = {
    400: "Invalid request.",
    401: "Authentication required.",
    403: "Access denied.",
    404: "Resource not found.",
    409: "The request conflicts with the current resource state.",
    413: "Request is too large.",
    415: "Unsupported media type.",
    422: "Unable to process the request.",
    429: "Too many requests. Please try again later.",
  };

  if (status >= 500) {
    const requestLogger = req.log || logger;

    requestLogger.error(
      {
        event: "http.request.error",
        statusCode: status,
        error: safeErrorDetails(error),
      },
      "API request failed",
    );
  }

  return res.status(status).json({
    message: status >= 500
      ? "Internal server error."
      : messages[status] || "Unable to process the request.",
  });
}
