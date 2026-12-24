import { apiRequest } from "./api";

export async function getEmployerProfile() {
  const data = await apiRequest("/employers/me");

  return data.user;
}

export async function updateEmployerProfile(profile) {
  const data = await apiRequest("/employers/me", {
    method: "PATCH",
    body: JSON.stringify(profile),
  });

  return data.profile;
}

export function calculateCompanyProfileCompleteness(profile) {
  if (!profile) return 0;

  const fields = [
    Boolean(profile.companyName?.trim()),
    Boolean(profile.description?.trim()),
    Boolean(profile.website?.trim()),
    Boolean(profile.location?.trim()),
  ];

  return Math.round(
    (fields.filter(Boolean).length / fields.length) * 100
  );
}
