export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const TOKEN_KEY = "devhire-access-token";

export const SESSION_EXPIRED_EVENT =
  "devhire:session-expired";

const PUBLIC_AUTH_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/mfa/verify",
  "/auth/register",
  "/auth/register/employer",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

export function notifySessionExpired(token) {
  if (
    !token ||
    localStorage.getItem(TOKEN_KEY) !== token
  ) return;

  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: { token },
    }),
  );
}

export async function apiRequest(endpoint, options = {}) {
  const isPublicAuth = PUBLIC_AUTH_ENDPOINTS.has(
    endpoint.split("?")[0],
  );

  const token = isPublicAuth
    ? null
    : localStorage.getItem(TOKEN_KEY);

  const headers = new Headers(options.headers || {});

  const isFormData = options.body instanceof FormData;

  if (options.body && !isFormData) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  if (isFormData) {
    headers.delete("Content-Type");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      !isPublicAuth
    ) {
      notifySessionExpired(token);
    }
    const error = new Error(data.message || "Something went wrong.");

    error.status = response.status;
    error.details = data.errors;

    throw error;
  }

  return data;
}
