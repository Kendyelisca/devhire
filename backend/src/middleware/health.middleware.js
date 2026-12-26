import { prisma } from "../config/prisma.js";
import { databaseReady } from "../config/metrics.js";
import { logger, safeErrorDetails } from "../config/logger.js";

let draining = false;
let pendingCheck = null;

export function markServerDraining() {
  draining = true;
  databaseReady.set(0);
}

export function livenessHandler(req, res) {
  res.set("Cache-Control", "no-store");

  return res.json({
    status: "alive",
    service: "DevHire API",
  });
}

async function checkDatabase() {
  if (!pendingCheck) {
    pendingCheck = prisma.$queryRaw`SELECT 1`
      .finally(() => {
        pendingCheck = null;
      });
  }

  let timer;

  try {
    await Promise.race([
      pendingCheck,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error("Readiness timeout");
          error.name = "TimeoutError";
          reject(error);
        }, 3000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function readinessHandler(req, res) {
  res.set("Cache-Control", "no-store");

  if (draining) {
    return res.status(503).json({
      status: "not_ready",
    });
  }

  try {
    await checkDatabase();

    if (draining) {
      return res.status(503).json({
        status: "not_ready",
      });
    }

    databaseReady.set(1);

    return res.json({
      status: "ready",
      database: "connected",
    });
  } catch (error) {
    databaseReady.set(0);

    (req.log || logger).warn(
      {
        event: "database.readiness.failed",
        error: safeErrorDetails(error),
      },
      "Database readiness check failed",
    );

    return res.status(503).json({
      status: "not_ready",
      database: "unavailable",
    });
  }
}
