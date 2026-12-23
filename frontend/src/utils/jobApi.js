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

export async function createJob(formData) {
  const payload = {
    title: formData.role.trim(),
    description: formData.description.trim(),
    requirements: formData.requirements.trim(),
    responsibilities: formData.responsibilities
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
    tags: formData.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    workplaceType: workplaceTypes[formData.location],
    employmentType: employmentTypes[formData.type],
    experienceLevel: formData.experienceLevel,
    salaryDisplay: formData.salary.trim(),
    currency: formData.currency,
  };

  const data = await apiRequest("/employers/jobs", {
    method: "POST",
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
  const data = await apiRequest(`/jobs/${jobId}`);

  return normalizeJob(data.job);
}

export async function updateJob(jobId, payload) {
  return apiRequest(`/employers/jobs/${jobId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteJob(jobId) {
  return apiRequest(`/employers/jobs/${jobId}`, {
    method: "DELETE",
  });
}
