-- CreateEnum
CREATE TYPE "JobModerationStatus" AS ENUM ('ALLOWED', 'BLOCKED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminAuditAction" ADD VALUE 'JOB_BLOCKED';
ALTER TYPE "AdminAuditAction" ADD VALUE 'JOB_RESTORED';

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "moderatedAt" TIMESTAMP(3),
ADD COLUMN     "moderationStatus" "JobModerationStatus" NOT NULL DEFAULT 'ALLOWED';

-- CreateIndex
CREATE INDEX "jobs_moderationStatus_status_idx" ON "jobs"("moderationStatus", "status");
