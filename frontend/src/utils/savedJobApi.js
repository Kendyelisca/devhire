import { apiRequest } from "./api";
import { normalizeJob } from "./jobApi";

export async function getSavedJobs() {
  const data = await apiRequest("/developers/saved-jobs");

  return data.savedJobs.map((record) => ({
    ...normalizeJob(record.job),
    savedJobId: record.id,
    savedAt: record.createdAt,
  }));
}

export async function saveJob(jobId) {
  const data = await apiRequest(
    `/developers/saved-jobs/${encodeURIComponent(jobId)}`,
    {
      method: "POST",
    }
  );

  return data.savedJob;
}

export async function removeSavedJob(jobId) {
  return apiRequest(
    `/developers/saved-jobs/${encodeURIComponent(jobId)}`,
    {
      method: "DELETE",
    }
  );
}
