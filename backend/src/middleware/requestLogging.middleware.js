import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

import { logger } from "../config/logger.js";

import {
  httpRequestsInFlight,
  recordHttpRequest,
  recordSecurityEvent,
} from "../config/metrics.js";

const allowedMethods = new Set([
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
]);

const routeGroups = [
  "/api/auth",
  "/api/admin",
  "/api/developers",
  "/api/employers",
  "/api/jobs",
  "/api/reports",
  "/api/notifications",
  "/api/conversations",
];

export function getRequestGroup(req) {
  const path = req.originalUrl.split("?")[0];

  if (path === "/") return "/";
  if (path === "/api/health") return "/api/health";
  if (path === "/api/health/live") return "/api/health/live";
  if (path === "/api/health/ready") return "/api/health/ready";

  for (const group of routeGroups) {
    if (
      path === group ||
      path.startsWith(`${group}/`)
    ) {
      return group;
    }
  }

  return "unmatched";
}

export function getRequestMethod(req) {
  return allowedMethods.has(req.method)
    ? req.method
    : "OTHER";
}

export function requestLogging(req, res, next) {
  const requestId = randomUUID();
  const startedAt = performance.now();

  const method = getRequestMethod(req);
  const routeGroup = getRequestGroup(req);

  req.requestId = requestId;

  req.log = logger.child({
    requestId,
    method,
    routeGroup,
  });

  res.setHeader("X-Request-ID", requestId);

  httpRequestsInFlight.inc();

  let recorded = false;

  function record(aborted = false) {
    if (recorded) return;

    recorded = true;

    const durationMs = Math.round(
      (performance.now() - startedAt) * 100,
    ) / 100;

    const statusCode = aborted
      ? 499
      : res.statusCode;

    httpRequestsInFlight.dec();

    recordHttpRequest({
      method,
      routeGroup,
      statusCode,
      durationMs,
    });

    if (statusCode === 401) {
      recordSecurityEvent("authentication_required");
    } else if (statusCode === 403) {
      recordSecurityEvent("access_denied");
    } else if (statusCode === 429) {
      recordSecurityEvent("rate_limited");
    }

    const details = {
      event: "http.request.completed",
      statusCode,
      durationMs,
      aborted,
    };

    if (aborted) {
      req.log.warn(details, "HTTP request aborted");
    } else if (statusCode >= 500) {
      req.log.error(details, "HTTP request failed");
    } else if (statusCode >= 400) {
      req.log.warn(details, "HTTP request rejected");
    } else if (durationMs >= 1000) {
      req.log.warn(details, "Slow HTTP request");
    } else {
      req.log.info(details, "HTTP request completed");
    }
  }

  res.once("finish", () => {
    record(false);
  });

  res.once("close", () => {
    if (!res.writableFinished) {
      record(true);
    }
  });

  next();
}
