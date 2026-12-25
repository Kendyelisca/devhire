-- AlterTable
ALTER TABLE "users" ADD COLUMN     "lastSeenAt" TIMESTAMP(3),
ADD COLUMN     "showOnlineStatus" BOOLEAN NOT NULL DEFAULT false;
