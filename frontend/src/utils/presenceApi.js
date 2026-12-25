import { apiRequest } from "./api";

export function getPresencePreference({ signal } = {}) {
  return apiRequest("/auth/presence", {
    method: "GET",
    signal,
    cache: "no-store",
  });
}

export function updatePresencePreference(showOnlineStatus) {
  if (typeof showOnlineStatus !== "boolean") {
    throw new Error("Invalid presence preference.");
  }

  return apiRequest("/auth/presence", {
    method: "PATCH",
    body: JSON.stringify({ showOnlineStatus }),
  });
}
