import { apiRequest, authenticatedFetch, TOKEN_KEY } from "./api";

export const APPLICATION_STATUS_LABELS = {
  SUBMITTED: "Submitted",
  REVIEWING: "Reviewing",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export const APPLICATION_STATUS_TRANSITIONS = {
  SUBMITTED: ["REVIEWING", "SHORTLISTED", "REJECTED"],
  REVIEWING: ["SHORTLISTED", "INTERVIEW", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "HIRED", "REJECTED"],
  INTERVIEW: ["HIRED", "REJECTED"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export function normalizeApplication(application) {
  return {
    ...application,
    fullName: application.user?.name || "Candidate",
    email: application.user?.email || "",
    jobRole: application.job?.title || "Job unavailable",
    company: application.job?.employer?.companyName || "Company",
    cvName: application.cv?.fileName || null,
    cvStored: Boolean(application.cv?.id),
    statusLabel:
      APPLICATION_STATUS_LABELS[application.status] ||
      application.status,
  };
}

export function canWithdrawApplication(status) {
  return [
    "SUBMITTED",
    "REVIEWING",
    "SHORTLISTED",
    "INTERVIEW",
  ].includes(status);
}

export async function submitApplication(jobId, cv, coverLetter = "") {
  const formData = new FormData();

  formData.append("cv", cv);
  formData.append("coverLetter", coverLetter.trim());

  const data = await apiRequest(`/jobs/${jobId}/applications`, {
    method: "POST",
    body: formData,
  });

  return normalizeApplication(data.application);
}

export async function getDeveloperApplications() {
  const data = await apiRequest("/developers/applications");
  return data.applications.map(normalizeApplication);
}

export async function getEmployerApplications() {
  const data = await apiRequest("/employers/applications");
  return data.applications.map(normalizeApplication);
}

export async function withdrawApplication(applicationId) {
  return apiRequest(`/developers/applications/${applicationId}/withdraw`, {
    method: "PATCH",
  });
}

export async function updateApplicationStatus(applicationId, status) {
  return apiRequest(`/employers/applications/${applicationId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function downloadApplicationCV(
  applicationId,
  fileName = "candidate-cv.pdf",
) {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    const error = new Error("Please sign in again.");
    error.status = 401;
    throw error;
  }

  const response = await authenticatedFetch(
    `/employers/applications/${applicationId}/cv`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  if (localStorage.getItem(TOKEN_KEY) !== token) {
    throw new Error("Authentication session changed.");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(
      data.message || "Unable to download this CV.",
    );

    error.status = response.status;
    throw error;
  }

  const blob = await response.blob();
  if (localStorage.getItem(TOKEN_KEY) !== token) {
    throw new Error("Authentication session changed.");
  }
  const fileUrl = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");

  downloadLink.href = fileUrl;
  downloadLink.download = fileName;

  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();

  setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}
