-- CreateEnum
CREATE TYPE "AdminMfaChallengePurpose" AS ENUM ('ENROLLMENT', 'LOGIN');

-- CreateTable
CREATE TABLE "admin_mfa" (
    "userId" UUID NOT NULL,
    "encryptedSecret" TEXT NOT NULL,
    "enabledAt" TIMESTAMP(3),
    "lastUsedStep" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_mfa_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "admin_mfa_challenges" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "purpose" "AdminMfaChallengePurpose" NOT NULL,
    "sessionVersion" INTEGER NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_mfa_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_mfa_recovery_codes" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "codeHash" TEXT NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_mfa_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_mfa_challenges_tokenHash_key" ON "admin_mfa_challenges"("tokenHash");

-- CreateIndex
CREATE INDEX "admin_mfa_challenges_userId_expiresAt_idx" ON "admin_mfa_challenges"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "admin_mfa_challenges_expiresAt_idx" ON "admin_mfa_challenges"("expiresAt");

-- CreateIndex
CREATE INDEX "admin_mfa_recovery_codes_userId_consumedAt_idx" ON "admin_mfa_recovery_codes"("userId", "consumedAt");

-- CreateIndex
CREATE UNIQUE INDEX "admin_mfa_recovery_codes_userId_codeHash_key" ON "admin_mfa_recovery_codes"("userId", "codeHash");

-- AddForeignKey
ALTER TABLE "admin_mfa" ADD CONSTRAINT "admin_mfa_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_mfa_challenges" ADD CONSTRAINT "admin_mfa_challenges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_mfa_recovery_codes" ADD CONSTRAINT "admin_mfa_recovery_codes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
