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
    return res.status(403).json({
      message: "Request origin could not be verified.",
    });
  }

  return next();
}
