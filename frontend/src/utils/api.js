export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

export const TOKEN_KEY = "devhire-session-id";

export const SESSION_EXPIRED_EVENT =
  "devhire:session-expired";

localStorage.removeItem("devhire-access-token");

const PUBLIC_AUTH_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/register/employer",
  "/auth/mfa/verify",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/refresh",
  "/auth/logout",
]);

let refreshPromise = null;

export function notifySessionExpired(token) {
  if (
    !token ||
    localStorage.getItem(TOKEN_KEY) !== token
  ) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: { token },
    }),
  );
}

async function sendRequest(endpoint, options = {}) {
  const headers = new Headers(options.headers || {});

  const method = (
    options.method || "GET"
  ).toUpperCase();

  headers.delete("Authorization");

  if (
    !["GET", "HEAD", "OPTIONS"].includes(method)
  ) {
    headers.set("X-DevHire-Request", "1");
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set(
      "Content-Type",
      "application/json",
    );
  }

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });
}

async function readResponse(response) {
  const contentType =
    response.headers.get("content-type") || "";

  if (response.status === 204) {
    return null;
  }

  if (!contentType.toLowerCase().includes("application/json")) {
    const error = new Error(
      "The service is temporarily unavailable. Please try again later.",
    );

    error.status = response.ok ? 503 : response.status;
    throw error;
  }

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data.message || "Request failed.",
    );

    error.status = response.status;
    error.details = data.errors || [];

    throw error;
  }

  return data;
}

export async function refreshSession(
  expectedSessionId = localStorage.getItem(TOKEN_KEY),
) {
  if (!expectedSessionId) {
    return false;
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  const renew = async () => {
    if (
      localStorage.getItem(TOKEN_KEY) !==
      expectedSessionId
    ) {
      return false;
    }

    // Another tab may have refreshed while
    // this tab was waiting for the lock.
    const current = await sendRequest(
      "/auth/me",
      { cache: "no-store" },
    );

    if (current.ok) {
      const data = await readResponse(current);

      return (
        data.sessionId === expectedSessionId &&
        localStorage.getItem(TOKEN_KEY) ===
          expectedSessionId
      );
    }

    if (current.status !== 401) {
      await readResponse(current);
      return false;
    }

    const response = await sendRequest(
      "/auth/refresh",
      {
        method: "POST",
        cache: "no-store",
      },
    );

    if (response.status === 401) {
      notifySessionExpired(expectedSessionId);
      return false;
    }

    const data = await readResponse(response);

    return (
      data.authenticated === true &&
      data.sessionId === expectedSessionId &&
      localStorage.getItem(TOKEN_KEY) ===
        expectedSessionId
    );
  };

  refreshPromise = (
    navigator.locks?.request
      ? navigator.locks.request(
          "devhire-session-refresh",
          renew,
        )
      : Promise.resolve(false)
  ).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function requiresAuthentication(response) {
  if (response.status !== 401) {
    return false;
  }

  const data = await response.clone().json().catch(
    () => ({}),
  );

  return data.code === "AUTH_REQUIRED";
}

export async function authenticatedFetch(
  endpoint,
  options = {},
) {
  const sessionId = localStorage.getItem(TOKEN_KEY);

  const isPublic = PUBLIC_AUTH_ENDPOINTS.has(
    endpoint.split("?")[0],
  );

  let response = await sendRequest(
    endpoint,
    options,
  );

  if (
    await requiresAuthentication(response) &&
    !isPublic &&
    sessionId &&
    localStorage.getItem(TOKEN_KEY) === sessionId
  ) {
    const refreshed = await refreshSession(
      sessionId,
    );

    if (
      refreshed &&
      localStorage.getItem(TOKEN_KEY) === sessionId
    ) {
      response = await sendRequest(
        endpoint,
        options,
      );
    }

    if (await requiresAuthentication(response)) {
      notifySessionExpired(sessionId);
    }
  }

  return response;
}

export async function apiRequest(
  endpoint,
  options = {},
) {
  const response = await authenticatedFetch(
    endpoint,
    options,
  );

  return readResponse(response);
}
