import "dotenv/config";

const isProduction = process.env.NODE_ENV === "production";

function parseOrigin(value, name) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} contains an invalid URL.`);
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${name} must contain valid HTTP origins.`);
  }

  if (isProduction && url.protocol !== "https:") {
    throw new Error(`${name} must use HTTPS in production.`);
  }

  return url.origin;
}

function getAllowedOrigins() {
  const configured = (process.env.CLIENT_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (isProduction && !configured.length) {
    throw new Error(
      "CLIENT_ORIGINS must be configured in production.",
    );
  }

  const origins = configured.length
    ? configured
    : [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ];

  return Object.freeze([
    ...new Set(
      origins.map((origin) =>
        parseOrigin(origin, "CLIENT_ORIGINS"),
      ),
    ),
  ]);
}

function getTrustProxy() {
  const value = process.env.TRUST_PROXY?.trim();

  if (!value || value === "0" || value === "false") {
    return false;
  }

  if (!/^[1-9][0-9]*$/.test(value)) {
    throw new Error(
      "TRUST_PROXY must be false or a positive proxy hop count.",
    );
  }

  const hops = Number(value);

  if (!Number.isSafeInteger(hops) || hops > 5) {
    throw new Error("Invalid TRUST_PROXY configuration.");
  }

  return hops;
}

function validateEnvironment() {
  const required = [
    "DATABASE_URL",
    "JWT_SECRET",
  ];

  for (const name of required) {
    if (!process.env[name]?.trim()) {
      throw new Error(`${name} must be configured.`);
    }
  }

  if (isProduction) {
    if (Buffer.byteLength(process.env.JWT_SECRET) < 32) {
      throw new Error(
        "JWT_SECRET must be at least 32 bytes in production.",
      );
    }

    if (!process.env.FRONTEND_URL?.trim()) {
      throw new Error(
        "FRONTEND_URL must be configured in production.",
      );
    }

    parseOrigin(
      process.env.FRONTEND_URL,
      "FRONTEND_URL",
    );
  }

  const port = Number(process.env.PORT || 5000);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Invalid PORT configuration.");
  }

  return port;
}

const port = validateEnvironment();
const allowedOrigins = getAllowedOrigins();

if (
  isProduction &&
  !allowedOrigins.includes(
    parseOrigin(process.env.FRONTEND_URL, "FRONTEND_URL"),
  )
) {
  throw new Error(
    "FRONTEND_URL must be included in CLIENT_ORIGINS.",
  );
}

export const securityConfig = Object.freeze({
  isProduction,
  port,
  allowedOrigins,
  trustProxy: getTrustProxy(),
  jsonLimit: "100kb",
});

export function isAllowedOrigin(origin) {
  return (
    origin === undefined ||
    securityConfig.allowedOrigins.includes(origin)
  );
}
