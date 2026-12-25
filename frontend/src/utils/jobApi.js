import { apiRequest } from "./api";

const employmentTypes = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Contract: "CONTRACT",
  Freelance: "FREELANCE",
  Internship: "INTERNSHIP",
};

const workplaceTypes = {
  Remote: "REMOTE",
  Hybrid: "HYBRID",
  "On-site": "ONSITE",
};

const employmentLabels = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  FREELANCE: "Freelance",
  INTERNSHIP: "Internship",
};

const workplaceLabels = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
};

const statusLabels = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
  EXPIRED: "Expired",
};

export function getJobStatus(job, now = Date.now()) {
  if (
    job.status === "PUBLISHED" &&
    job.expiresAt &&
    new Date(job.expiresAt).getTime() <= now
  ) {
    return "EXPIRED";
  }

  return job.status || "UNKNOWN";
}

export function getJobStatusLabel(job) {
  return statusLabels[getJobStatus(job)] || "Unknown";
}

export function normalizeJob(job) {
  const company = job.employer?.companyName || "Company";

  return {
    ...job,
    company,
    role: job.title,
    type: employmentLabels[job.employmentType] || job.employmentType,
    location: workplaceLabels[job.workplaceType] || job.location,
    geographicLocation: job.location,
    salary: job.salaryDisplay || "Not disclosed",
    initials: company.charAt(0).toUpperCase(),
    color: "purple",
    tags: job.tags || [],
    responsibilities: job.responsibilities || [],
    requirements: Array.isArray(job.requirements)
      ? job.requirements
      : (job.requirements || "")
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
    isEmployerCreated: true,
  };
}

function splitItems(value, separator) {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  return (value || "")
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);
}

function serializeExpiration(value) {
  if (value === null || value === "") {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Please provide a valid application deadline.");
  }

  return date.toISOString();
}

export function buildJobPayload(formData) {
  const payload = {
    title: (formData.role || "").trim(),
    description: (formData.description || "").trim(),
    requirements: Array.isArray(formData.requirements)
      ? formData.requirements.join("\n").trim()
      : (formData.requirements || "").trim(),
    responsibilities: splitItems(
      formData.responsibilities,
      "\n",
    ),
    tags: splitItems(formData.tags, ","),
    workplaceType: workplaceTypes[formData.location],
    employmentType: employmentTypes[formData.type],
    experienceLevel: formData.experienceLevel,
    salaryDisplay: (formData.salary || "").trim(),
    currency: formData.currency,
  };

  if (formData.geographicLocation !== undefined) {
    payload.location = (formData.geographicLocation || "").trim();
  }

  if (formData.expiresAt !== undefined) {
    payload.expiresAt = serializeExpiration(formData.expiresAt);
  }

  return payload;
}

export async function createJob(
  formData,
  status = "PUBLISHED",
  requestKey,
) {
  if (!["DRAFT", "PUBLISHED"].includes(status)) {
    throw new Error("Invalid job creation status.");
  }

  if (
    requestKey !== undefined &&
    (
      typeof requestKey !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        requestKey,
      )
    )
  ) {
    throw new Error("Invalid job creation request key.");
  }

  const payload = {
    ...buildJobPayload(formData),
    status,
  };

  const headers = {};

  if (requestKey !== undefined) {
    headers["Idempotency-Key"] = requestKey;
  }

  const data = await apiRequest("/employers/jobs", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  return normalizeJob(data.job);
}

export async function getJobs() {
  const data = await apiRequest("/jobs");

  return data.jobs.map(normalizeJob);
}

export async function getEmployerJobs() {
  const data = await apiRequest("/employers/jobs");

  return data.jobs.map(normalizeJob);
}

export async function getJobById(jobId) {
  const data = await apiRequest(
    `/jobs/${encodeURIComponent(jobId)}`,
  );

  return normalizeJob(data.job);
}

export async function getEmployerJobById(jobId) {
  const data = await apiRequest(
    `/employers/jobs/${encodeURIComponent(jobId)}`,
  );

  return normalizeJob(data.job);
}

export async function updateJob(jobId, payload) {
  return apiRequest(
    `/employers/jobs/${encodeURIComponent(jobId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateJobStatus(jobId, status) {
  if (!["PUBLISHED", "CLOSED", "ARCHIVED"].includes(status)) {
    throw new Error("Invalid job status.");
  }

  const data = await apiRequest(
    `/employers/jobs/${encodeURIComponent(jobId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );

  return normalizeJob(data.job);
}

export async function deleteJob(jobId) {
  return apiRequest(
    `/employers/jobs/${encodeURIComponent(jobId)}`,
    {
      method: "DELETE",
    },
  );
}

export async function searchJobs(filters = {}, options = {}) {
  const params = new URLSearchParams();

  const allowedFilters = [
    "q",
    "location",
    "workplaceType",
    "employmentType",
    "experienceLevel",
    "currency",
    "minSalary",
    "maxSalary",
    "sort",
    "page",
    "limit",
  ];

  for (const key of allowedFilters) {
    const value = filters[key];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      params.set(key, String(value).trim());
    }
  }

  if (!params.has("page")) {
    params.set("page", "1");
  }

  if (!params.has("limit")) {
    params.set("limit", "12");
  }

  const data = await apiRequest(
    `/jobs?${params.toString()}`,
    {
      signal: options.signal,
    }
  );

  if (
    !Array.isArray(data.jobs) ||
    !data.pagination
  ) {
    throw new Error("Invalid job search response.");
  }

  return {
    jobs: data.jobs.map(normalizeJob),
    pagination: data.pagination,
  };
}
