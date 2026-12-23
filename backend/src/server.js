import "dotenv/config";
import express from "express";
import cors from "cors";

import { prisma } from "./config/prisma.js";
import authRoutes from "./routes/auth.routes.js";
import developerRoutes from "./routes/developer.routes.js";
import employerRoutes from "./routes/employer.routes.js";
import jobRoutes from "./routes/job.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "DevHire API is running 🚀",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      database: "connected",
      service: "DevHire API",
    });
  } catch (error) {
    console.error(error);

    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/developers", developerRoutes);
app.use("/api/employers", employerRoutes);
app.use("/api/jobs", jobRoutes);

// Global error handler
app.use((error, req, res, next) => {
  console.error("API Error:", error);

  res.status(error.status || 500).json({
    message:
      error.status && error.status < 500
        ? error.message
        : "Internal server error.",
  });
});

app.listen(PORT, () => {
  console.log(`🚀 DevHire API running at http://localhost:${PORT}`);
});
