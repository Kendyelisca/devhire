import { apiRequest } from "./api";

export function isValidSecurityToken(token) {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}

export function verifyEmail(token) {
  if (!isValidSecurityToken(token)) {
    throw new Error("Invalid verification link.");
  }

  return apiRequest("/auth/verify-email", {
    method: "POST",
    cache: "no-store",
    body: JSON.stringify({ token }),
  });
}

export function resendVerificationEmail() {
  return apiRequest("/auth/resend-verification", {
    method: "POST",
    cache: "no-store",
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    cache: "no-store",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
    }),
  });
}

export function resetPassword(token, password) {
  if (!isValidSecurityToken(token)) {
    throw new Error("Invalid password reset link.");
  }

  return apiRequest("/auth/reset-password", {
    method: "POST",
    cache: "no-store",
    body: JSON.stringify({
      token,
      password,
    }),
  });
}

export function readSecurityToken() {
  const params = new URLSearchParams(
    window.location.hash.slice(1),
  );

  const token = params.get("token");

  return isValidSecurityToken(token)
    ? token
    : null;
}

export function clearSecurityTokenFromUrl() {
  if (!window.location.hash) return;

  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname +
      window.location.search,
  );
}
