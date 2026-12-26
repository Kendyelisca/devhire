import { logger } from "../config/logger.js";
import { recordSecurityEvent } from "../config/metrics.js";
import { securityConfig } from "../config/security.js";

const SAFE_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export function protectAgainstCsrf(
  req,
  res,
  next,
) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("Origin");

  const requestHeader =
    req.get("X-DevHire-Request");

  if (
    typeof origin !== "string" ||
    !securityConfig.allowedOrigins.includes(origin) ||
    requestHeader !== "1"
  ) {
    recordSecurityEvent("csrf_rejected");

    (req.log || logger).warn(
      {
        event: "security.csrf.rejected",
      },
      "CSRF validation rejected request",
    );

    return res.status(403).json({
      message: "Request origin could not be verified.",
    });
  }

  return next();
}
