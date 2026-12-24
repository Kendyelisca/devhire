import { apiRequest } from "./api";

export async function getDeveloperProfile() {
  const data = await apiRequest("/developers/me");

  return data.user;
}

export async function updateDeveloperProfile(profile) {
  const data = await apiRequest("/developers/me", {
    method: "PATCH",
    body: JSON.stringify(profile),
  });

  return data.profile;
}

export function calculateProfileCompleteness(profile) {
  if (!profile) return 0;

  const fields = [
    Boolean(profile.headline?.trim()),
    Boolean(profile.bio?.trim()),
    Boolean(profile.location?.trim()),
    profile.yearsExperience != null,
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Boolean(profile.githubUrl?.trim()),
    Boolean(profile.linkedinUrl?.trim()),
    Boolean(profile.portfolioUrl?.trim()),
  ];

  const completed = fields.filter(Boolean).length;

  return Math.round((completed / fields.length) * 100);
}
