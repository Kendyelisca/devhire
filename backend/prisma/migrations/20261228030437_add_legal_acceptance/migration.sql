-- CreateTable
CREATE TABLE "legal_acceptances" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "termsVersion" VARCHAR(32) NOT NULL,
    "privacyVersion" VARCHAR(32) NOT NULL,
    "communityVersion" VARCHAR(32) NOT NULL,
    "recruitmentVersion" VARCHAR(32) NOT NULL,
    "language" VARCHAR(10) NOT NULL,
    "termsAccepted" BOOLEAN NOT NULL,
    "privacyAcknowledged" BOOLEAN NOT NULL,
    "adultConfirmed" BOOLEAN NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_acceptances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "legal_acceptances_userId_acceptedAt_idx" ON "legal_acceptances"("userId", "acceptedAt");

-- AddForeignKey
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
