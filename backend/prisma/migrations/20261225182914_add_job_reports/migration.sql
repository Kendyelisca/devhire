-- CreateEnum
CREATE TYPE "JobReportCategory" AS ENUM ('SCAM', 'SPAM', 'DISCRIMINATION', 'MISLEADING_INFORMATION', 'INAPPROPRIATE_CONTENT', 'OTHER');

-- CreateEnum
CREATE TYPE "JobReportStatus" AS ENUM ('PENDING', 'INVESTIGATING', 'RESOLVED', 'DISMISSED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminAuditAction" ADD VALUE 'REPORT_INVESTIGATING';
ALTER TYPE "AdminAuditAction" ADD VALUE 'REPORT_RESOLVED';
ALTER TYPE "AdminAuditAction" ADD VALUE 'REPORT_DISMISSED';

-- CreateTable
CREATE TABLE "job_reports" (
    "id" UUID NOT NULL,
    "jobId" UUID NOT NULL,
    "reporterId" UUID NOT NULL,
    "reviewerId" UUID,
    "category" "JobReportCategory" NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "status" "JobReportStatus" NOT NULL DEFAULT 'PENDING',
    "resolution" VARCHAR(2000),
    "reviewedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_reports_status_createdAt_idx" ON "job_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "job_reports_jobId_status_idx" ON "job_reports"("jobId", "status");

-- CreateIndex
CREATE INDEX "job_reports_reporterId_createdAt_idx" ON "job_reports"("reporterId", "createdAt");

-- CreateIndex
CREATE INDEX "job_reports_reviewerId_idx" ON "job_reports"("reviewerId");

-- CreateIndex
CREATE INDEX "job_reports_category_status_idx" ON "job_reports"("category", "status");

-- CreateIndex
CREATE UNIQUE INDEX "job_reports_jobId_reporterId_key" ON "job_reports"("jobId", "reporterId");

-- AddForeignKey
ALTER TABLE "job_reports" ADD CONSTRAINT "job_reports_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_reports" ADD CONSTRAINT "job_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_reports" ADD CONSTRAINT "job_reports_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
