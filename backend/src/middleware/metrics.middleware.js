import "dotenv/config";

import {
  createHash,
  timingSafeEqual,
} from "node:crypto";

import { metricsRegistry } from "../config/metrics.js";
import { logger, safeErrorDetails } from "../config/logger.js";

const enabled =
  process.env.METRICS_ENABLED === "true";

const token =
  process.env.METRICS_TOKEN || "";

if (enabled && !/^[a-f0-9]{64}$/i.test(token)) {
  throw new Error(
    "METRICS_TOKEN must contain 64 hexadecimal characters.",
  );
}

function digest(value) {
  return createHash("sha256")
    .update(value)
    .digest();
}

const expectedDigest = digest(token);

export async function metricsHandler(req, res) {
  res.set("Cache-Control", "no-store");

  if (!enabled) {
    return res.status(404).json({
      message: "Resource not found.",
    });
  }

  const authorization =
    req.headers.authorization || "";

  const match = /^Bearer ([a-f0-9]{64})$/i.exec(
    authorization,
  );

  if (
    !match ||
    !timingSafeEqual(
      digest(match[1]),
      expectedDigest,
    )
  ) {
    return res.status(404).json({
      message: "Resource not found.",
    });
  }

  try {
    const metrics = await metricsRegistry.metrics();

    res.set(
      "Content-Type",
      metricsRegistry.contentType,
    );

    return res.end(metrics);
  } catch (error) {
    (req.log || logger).error(
      {
        event: "metrics.collection.failed",
        error: safeErrorDetails(error),
      },
      "Metrics collection failed",
    );

    return res.status(503).json({
      message: "Metrics unavailable.",
    });
  }
}
