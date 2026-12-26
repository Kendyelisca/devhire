-- CreateEnum
CREATE TYPE "CVStorageProvider" AS ENUM ('LOCAL', 'R2');

-- AlterTable
ALTER TABLE "cvs" ADD COLUMN     "storageProvider" "CVStorageProvider" NOT NULL DEFAULT 'LOCAL';
