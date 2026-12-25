import { apiRequest } from "./api";

export const REPORT_CATEGORIES = [
  { value: "SCAM", label: "Fraud or recruitment scam" },
  { value: "SPAM", label: "Spam or fake vacancy" },
  { value: "DISCRIMINATION", label: "Discrimination" },
  {
    value: "MISLEADING_INFORMATION",
    label: "Misleading job information",
  },
  {
    value: "INAPPROPRIATE_CONTENT",
    label: "Inappropriate content",
  },
  { value: "OTHER", label: "Other violation" },
];

export const REPORT_STATUS_LABELS = {
  PENDING: "Pending review",
  INVESTIGATING: "Under investigation",
  RESOLVED: "Resolved",
  DISMISSED: "Dismissed",
};

export async function reportJob({
  jobId,
  category,
  description,
}) {
  const result = await apiRequest("/reports", {
    method: "POST",
    cache: "no-store",

    body: JSON.stringify({
      jobId,
      category,
      description: description.trim(),
    }),
  });

  if (!result.success || !result.report) {
    throw new Error("Unable to submit your report.");
  }

  return result;
}

export async function getMyJobReports({
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const result = await apiRequest(
    `/reports/me?${params.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.reports) ||
    !result.pagination
  ) {
    throw new Error("Unable to load your reports.");
  }

  return result;
}
