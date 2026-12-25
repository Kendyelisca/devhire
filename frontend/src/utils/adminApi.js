import { apiRequest } from "./api";

export async function getAdminStatistics({ signal } = {}) {
  const result = await apiRequest("/admin/statistics", {
    signal,
    cache: "no-store",
  });

  if (!result.success || !result.statistics) {
    throw new Error(
      "Unable to retrieve platform statistics.",
    );
  }

  return result.statistics;
}

export async function getAdminUsers({
  search = "",
  role = "",
  status = "",
  verification = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (role) params.set("role", role);
  if (status) params.set("status", status);

  if (verification) {
    params.set("verification", verification);
  }

  const result = await apiRequest(
    `/admin/users?${params.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.users) ||
    !result.pagination
  ) {
    throw new Error("Unable to retrieve users.");
  }

  return result;
}

export async function getAdminUserDetails(
  userId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/users/${encodeURIComponent(userId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.user) {
    throw new Error("Unable to retrieve user details.");
  }

  return result.user;
}

export async function updateAdminAccountStatus(
  userId,
  { isActive, reason },
) {
  const result = await apiRequest(
    `/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      cache: "no-store",
      body: JSON.stringify({
        isActive,
        reason: reason.trim(),
      }),
    },
  );

  if (!result.success || !result.user) {
    throw new Error("Unable to update account status.");
  }

  return result;
}

export async function getAdminEmployers({
  search = "",
  status = "",
  verification = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (status) {
    params.set("status", status);
  }

  if (verification) {
    params.set("verification", verification);
  }

  const result = await apiRequest(
    `/admin/employers?${params.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.employers) ||
    !result.pagination ||
    !result.summary
  ) {
    throw new Error(
      "Unable to load registered employers.",
    );
  }

  return result;
}

export async function getAdminEmployerDetails(
  employerId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/employers/${encodeURIComponent(employerId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.employer) {
    throw new Error(
      "Unable to load employer details.",
    );
  }

  return result.employer;
}

export async function getAdminJobs({
  search = "",
  status = "",
  moderationStatus = "",
  employerStatus = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (status) {
    params.set("status", status);
  }

  if (moderationStatus) {
    params.set(
      "moderationStatus",
      moderationStatus,
    );
  }

  if (employerStatus) {
    params.set(
      "employerStatus",
      employerStatus,
    );
  }

  const result = await apiRequest(
    `/admin/jobs?${params.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.jobs) ||
    !result.pagination ||
    !result.summary
  ) {
    throw new Error(
      "Unable to load administrative jobs.",
    );
  }

  return result;
}

export async function getAdminJobDetails(
  jobId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/jobs/${encodeURIComponent(jobId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.job) {
    throw new Error(
      "Unable to load job details.",
    );
  }

  return result.job;
}

export async function updateAdminJobModeration(
  jobId,
  { moderationStatus, reason },
) {
  const result = await apiRequest(
    `/admin/jobs/${encodeURIComponent(jobId)}/moderation`,
    {
      method: "PATCH",
      cache: "no-store",

      body: JSON.stringify({
        moderationStatus,
        reason: reason.trim(),
      }),
    },
  );

  if (
    !result.success ||
    !result.job ||
    !result.auditLog
  ) {
    throw new Error(
      "Unable to update job moderation.",
    );
  }

  return result;
}


export async function getAdminReports({
  search = "",
  status = "",
  category = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (status) params.set("status", status);
  if (category) params.set("category", category);

  const result = await apiRequest(
    `/admin/reports?${params.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.reports) ||
    !result.pagination ||
    !result.summary
  ) {
    throw new Error("Unable to load administrative reports.");
  }

  return result;
}

export async function getAdminReportDetails(
  reportId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/reports/${encodeURIComponent(reportId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.report) {
    throw new Error("Unable to load report details.");
  }

  return result.report;
}

export async function updateAdminReportStatus(
  reportId,
  { status, reason },
) {
  const result = await apiRequest(
    `/admin/reports/${encodeURIComponent(reportId)}/status`,
    {
      method: "PATCH",
      cache: "no-store",

      body: JSON.stringify({
        status,
        reason: reason.trim(),
      }),
    },
  );

  if (
    !result.success ||
    !result.report ||
    !result.auditLog
  ) {
    throw new Error("Unable to update investigation status.");
  }

  return result;
}

export async function getAdminAuditLogs({
  search = "",
  action = "",
  targetType = "",
  actorId = "",
  targetId = "",
  from = "",
  to = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const filters = {
    search: search.trim(),
    action,
    targetType,
    actorId,
    targetId,
    from,
    to,
  };

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value);
    }
  }

  const result = await apiRequest(
    `/admin/audit-logs?${query.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.logs) ||
    !result.summary ||
    !result.pagination
  ) {
    throw new Error("Invalid audit logs response.");
  }

  return result;
}

export async function getAdminAuditLogDetails(
  logId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/audit-logs/${encodeURIComponent(logId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.log) {
    throw new Error("Invalid audit log details response.");
  }

  return result.log;
}

export async function getAdminApplications({
  search = "",
  status = "",
  jobId = "",
  employerId = "",
  developerId = "",
  page = 1,
  limit = 20,
  signal,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const filters = {
    search: search.trim(),
    status,
    jobId,
    employerId,
    developerId,
  };

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value);
    }
  }

  const result = await apiRequest(
    `/admin/applications?${query.toString()}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (
    !result.success ||
    !Array.isArray(result.applications) ||
    !result.summary ||
    !result.pagination
  ) {
    throw new Error(
      "Invalid administrative applications response.",
    );
  }

  return result;
}

export async function getAdminApplicationDetails(
  applicationId,
  { signal } = {},
) {
  const result = await apiRequest(
    `/admin/applications/${encodeURIComponent(applicationId)}`,
    {
      signal,
      cache: "no-store",
    },
  );

  if (!result.success || !result.application) {
    throw new Error("Invalid application details response.");
  }

  return result.application;
}
