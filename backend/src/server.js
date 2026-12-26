import { protectAgainstCsrf } from "./middleware/csrf.middleware.js";
import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { createServer } from "node:http";

import { securityConfig } from "./config/security.js";
import { prisma } from "./config/prisma.js";
import { logger, safeErrorDetails } from "./config/logger.js";
import { requestLogging } from "./middleware/requestLogging.middleware.js";

import {
  livenessHandler,
  readinessHandler,
  markServerDraining,
} from "./middleware/health.middleware.js";

import { metricsHandler } from "./middleware/metrics.middleware.js";

import {
  securityHeaders,
  validateRequestOrigin,
  apiCors,
  globalApiLimiter,
  notFoundHandler,
  apiErrorHandler,
} from "./middleware/security.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import developerRoutes from "./routes/developer.routes.js";
import employerRoutes from "./routes/employer.routes.js";
import jobRoutes from "./routes/job.routes.js";
import jobReportRoutes from "./routes/jobReport.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import messagingRoutes from "./routes/messaging.routes.js";

import { initializeSocketServer } from "./realtime/socket.js";

import { validateMfaEncryptionKey } from "./utils/mfaCrypto.js";
import { validateMailConfig } from "./config/mailer.js";

validateMfaEncryptionKey();
validateMailConfig();

const app = express();
const PORT = securityConfig.port;

app.disable("x-powered-by");
app.set("trust proxy", securityConfig.trustProxy);

app.use(requestLogging);
app.use(securityHeaders);
app.use(validateRequestOrigin);
app.use(apiCors);
app.use(cookieParser());
app.use("/api", protectAgainstCsrf);

app.get("/", (req, res) => {
  res.json({
    message: "DevHire API is running",
  });
});

app.get("/api/health", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      database: "connected",
      service: "DevHire API",
    });
  } catch (error) {
    (req.log || logger).error(
      {
        event: "database.health.failed",
        error: safeErrorDetails(error),
      },
      "Database health check failed",
    );

    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

app.get("/api/health/live", livenessHandler);

app.use("/api", globalApiLimiter);

app.get("/api/health/ready", readinessHandler);
app.get("/api/metrics", metricsHandler);

app.use(express.json({
  limit: securityConfig.jsonLimit,
  strict: true,
}));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/developers", developerRoutes);
app.use("/api/employers", employerRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/reports", jobReportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/conversations", messagingRoutes);

app.use(notFoundHandler);
app.use(apiErrorHandler);

const httpServer = createServer(app);

const io = initializeSocketServer(httpServer);

httpServer.listen(PORT, () => {
  logger.info(
    {
      event: "server.started",
      port: PORT,
      securityMode: securityConfig.isProduction
        ? "production"
        : "development",
    },
    "DevHire API started",
  );
});


let shuttingDown = false;

async function gracefulShutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;
  markServerDraining();

  logger.info({ event: "server.shutdown.started", signal }, "Graceful shutdown started");

  const forceShutdown = setTimeout(() => {
    logger.error({ event: "server.shutdown.timeout" }, "Graceful shutdown timed out");
    process.exit(1);
  }, 15000);

  forceShutdown.unref();

  try {
    await new Promise((resolve, reject) => {
      io.close((error) => {
        if (error && error.code !== "ERR_SERVER_NOT_RUNNING") {
          reject(error);
          return;
        }

        resolve();
      });

      httpServer.closeIdleConnections?.();
    });

    await prisma.$disconnect();

    clearTimeout(forceShutdown);

    logger.info({ event: "database.disconnected" }, "Database connections closed");
    logger.info({ event: "server.shutdown.completed" }, "DevHire API shutdown completed");

    process.exit(0);
  } catch {
    logger.error({ event: "server.shutdown.failed" }, "Graceful shutdown failed");
    process.exit(1);
  }
}

process.once("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});

process.once("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});
