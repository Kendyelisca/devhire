-- CreateTable
CREATE TABLE "job_creation_requests" (
    "id" UUID NOT NULL,
    "employerId" UUID NOT NULL,
    "requestKey" UUID NOT NULL,
    "payloadHash" VARCHAR(64) NOT NULL,
    "jobId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_creation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_creation_requests_jobId_key" ON "job_creation_requests"("jobId");

-- CreateIndex
CREATE UNIQUE INDEX "job_creation_requests_employerId_requestKey_key" ON "job_creation_requests"("employerId", "requestKey");

-- AddForeignKey
ALTER TABLE "job_creation_requests" ADD CONSTRAINT "job_creation_requests_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "employers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_creation_requests" ADD CONSTRAINT "job_creation_requests_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
