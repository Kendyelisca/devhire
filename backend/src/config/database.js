import "dotenv/config";

const production = process.env.NODE_ENV === "production";

function readInteger(name, fallback, min, max) {
  const raw = process.env[name];

  const value =
    raw === undefined || raw === ""
      ? fallback
      : Number(raw);

  if (
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new Error(`Invalid ${name} configuration.`);
  }

  return value;
}

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured.");
}

let databaseUrl;

try {
  databaseUrl = new URL(connectionString);
} catch {
  throw new Error("Invalid DATABASE_URL configuration.");
}

if (
  !["postgres:", "postgresql:"].includes(
    databaseUrl.protocol,
  ) ||
  !databaseUrl.hostname ||
  databaseUrl.pathname.length <= 1
) {
  throw new Error("Invalid PostgreSQL connection URL.");
}

const sslMode = (
  process.env.DATABASE_SSL_MODE ||
  (production ? "verify-full" : "disable")
).trim().toLowerCase();

if (!["disable", "verify-full"].includes(sslMode)) {
  throw new Error("Invalid DATABASE_SSL_MODE.");
}

if (production && sslMode !== "verify-full") {
  throw new Error(
    "Production database connections require verified TLS.",
  );
}

if (
  production &&
  [...databaseUrl.searchParams.keys()].some(
    (key) => /^(ssl|uselibpqcompat)/i.test(key),
  )
) {
  throw new Error(
    "Configure production TLS through DATABASE_SSL_MODE, not DATABASE_URL parameters.",
  );
}

const ca = process.env.DATABASE_SSL_CA?.replace(
  /\\n/g,
  "\n",
);

export const databaseConfig = Object.freeze({
  connectionString,

  max: readInteger(
    "DATABASE_POOL_MAX",
    10,
    1,
    100,
  ),

  idleTimeoutMillis: readInteger(
    "DATABASE_IDLE_TIMEOUT_MS",
    30000,
    1000,
    300000,
  ),

  connectionTimeoutMillis: readInteger(
    "DATABASE_CONNECTION_TIMEOUT_MS",
    10000,
    1000,
    60000,
  ),

  ssl:
    sslMode === "verify-full"
      ? {
          rejectUnauthorized: true,
          ...(ca ? { ca } : {}),
        }
      : false,

  enableChannelBinding: production,

  application_name: "devhire-api",
});
