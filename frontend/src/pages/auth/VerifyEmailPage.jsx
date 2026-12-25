import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { TOKEN_KEY } from "../../utils/api";

import {
  verifyEmail,
  readSecurityToken,
  clearSecurityTokenFromUrl,
} from "../../utils/accountSecurityApi";

import "./AccountSecurity.css";

export default function VerifyEmailPage() {
  const { user, refreshCurrentUser } = useAuth();

  const [token, setToken] = useState(readSecurityToken);

  const [status, setStatus] = useState(
    token ? "ready" : "invalid",
  );

  const [error, setError] = useState("");

  const lockRef = useRef(false);

  useEffect(() => {
    clearSecurityTokenFromUrl();
  }, []);

  const workspace = user
    ? user.role === "employer"
      ? "/employer"
      : "/applications"
    : "/login";

  async function handleVerification() {
    if (!token || lockRef.current) return;

    lockRef.current = true;

    const sessionToken = localStorage.getItem(TOKEN_KEY);

    setStatus("loading");
    setError("");

    try {
      const result = await verifyEmail(token);

      if (!result.success) {
        throw new Error("Unable to verify your email.");
      }

      setToken(null);
      setStatus("success");

      if (
        sessionToken &&
        localStorage.getItem(TOKEN_KEY) === sessionToken
      ) {
        try {
          await refreshCurrentUser();
        } catch {
          // Verification succeeded even if refresh failed.
        }
      }
    } catch (err) {
      if (err.status === 400) {
        setToken(null);
        setStatus("invalid");
      } else {
        setStatus("ready");
        setError(
          err.status === 429
            ? "Too many attempts. Please try again later."
            : "Unable to verify your email right now. Please try again.",
        );
      }
    } finally {
      lockRef.current = false;
    }
  }

  const isSuccess = status === "success";
  const isInvalid = status === "invalid";
  const isLoading = status === "loading";

  return (
    <main className="dh-security-page">
      <Link to="/" className="brand dh-security-brand">
        <span className="brand-icon">&lt;/&gt;</span>
        <span>
          dev<span className="brand-accent">hire</span>
        </span>
      </Link>

      <section
        className="dh-security-card"
        aria-labelledby="verification-title"
        aria-busy={isLoading}
      >
        <div
          className={`dh-security-icon ${
            isSuccess
              ? "is-success"
              : isInvalid
                ? "is-warning"
                : ""
          }`}
        >
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {isSuccess ? (
              <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </>
            ) : isInvalid ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6M12 17h.01" />
              </>
            ) : (
              <>
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="m3 7 9 6 9-6" />
              </>
            )}
          </svg>
        </div>

        <span className="section-kicker">
          ACCOUNT SECURITY
        </span>

        <h1 id="verification-title">
          {isSuccess
            ? "Email verified."
            : isInvalid
              ? "Invalid or expired link."
              : "Verify your email."}
        </h1>

        <p className="dh-security-description" role="status">
          {isSuccess
            ? "Your email address has been successfully verified."
            : isInvalid
              ? "This verification link is invalid, expired or has already been used. Request a new link from your account settings."
              : "Confirm your email address to help keep your DevHire account secure."}
        </p>

        {error && (
          <p className="dh-security-error" role="alert">
            {error}
          </p>
        )}

        {isSuccess ? (
          <Link
            to={workspace}
            className="btn btn-primary dh-security-action"
          >
            {user ? "Continue to DevHire" : "Sign in"}
          </Link>
        ) : isInvalid ? (
          <Link
            to={user ? "/settings" : "/login"}
            className="btn btn-primary dh-security-action"
          >
            {user ? "Go to account settings" : "Sign in"}
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-primary dh-security-action"
            disabled={isLoading}
            onClick={handleVerification}
          >
            {isLoading && (
              <span
                className="dh-security-spinner"
                aria-hidden="true"
              />
            )}

            {isLoading
              ? "Verifying your email..."
              : "Verify email address"}
          </button>
        )}

        <div className="dh-security-divider" />

        <Link
          className="dh-security-link"
          to={workspace}
        >
          &larr; {user ? "Back to workspace" : "Back to sign in"}
        </Link>
      </section>

      <footer className="dh-security-footer">
        Built for developers. Designed for what's next.
      </footer>
    </main>
  );
}
