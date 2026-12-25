import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { TOKEN_KEY } from "../../utils/api";

import {
  resetPassword,
  readSecurityToken,
  clearSecurityTokenFromUrl,
} from "../../utils/accountSecurityApi";

import "./AccountSecurity.css";

export default function ResetPasswordPage() {
  const { logout } = useAuth();

  const [token, setToken] = useState(readSecurityToken);

  const [status, setStatus] = useState(
    token ? "ready" : "invalid",
  );

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const lockRef = useRef(false);

  useEffect(() => {
    clearSecurityTokenFromUrl();
  }, []);

  const validLength =
    password.length >= 8 &&
    new TextEncoder().encode(password).length <= 72;

  const passwordsMatch =
    confirmation.length > 0 &&
    password === confirmation;

  const loading = status === "loading";
  const success = status === "success";
  const invalid = status === "invalid";

  async function handleSubmit(event) {
    event.preventDefault();

    if (!token || lockRef.current) return;

    if (!validLength || !passwordsMatch) {
      setError("Please check your password requirements.");
      return;
    }

    lockRef.current = true;

    const sessionToken = localStorage.getItem(TOKEN_KEY);

    setStatus("loading");
    setError("");

    try {
      const result = await resetPassword(token, password);

      if (!result.success) {
        throw new Error("Password reset failed.");
      }

      setToken(null);
      setPassword("");
      setConfirmation("");
      setStatus("success");

      if (
        sessionToken &&
        localStorage.getItem(TOKEN_KEY) === sessionToken
      ) {
        logout();
      }
    } catch (err) {
      if (err.status === 400) {
        setToken(null);
        setPassword("");
        setConfirmation("");
        setStatus("invalid");
      } else {
        setStatus("ready");

        setError(
          err.status === 429
            ? "Too many attempts. Please try again later."
            : "Unable to reset your password right now. Please try again.",
        );
      }
    } finally {
      lockRef.current = false;
    }
  }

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
        aria-labelledby="reset-password-title"
        aria-busy={loading}
      >
        <div className={`dh-security-icon ${
          success
            ? "is-success"
            : invalid
              ? "is-warning"
              : ""
        }`}>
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
            {success ? (
              <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </>
            ) : invalid ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6M12 17h.01" />
              </>
            ) : (
              <>
                <rect x="4" y="10" width="16" height="11" rx="3" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                <path d="M12 14v3" />
              </>
            )}
          </svg>
        </div>

        <span className="section-kicker">
          ACCOUNT RECOVERY
        </span>

        <h1 id="reset-password-title">
          {success
            ? "Password updated."
            : invalid
              ? "Invalid or expired link."
              : "Create a new password."}
        </h1>

        <p
          className="dh-security-description"
          role="status"
        >
          {success
            ? "Your password has been reset successfully. Sign in again with your new password."
            : invalid
              ? "This password reset link is invalid, expired or has already been used."
              : "Choose a strong, unique password to secure your DevHire account."}
        </p>

        {success ? (
          <Link
            to="/login"
            className="btn btn-primary dh-security-action"
          >
            Sign in with new password
          </Link>
        ) : invalid ? (
          <Link
            to="/forgot-password"
            className="btn btn-primary dh-security-action"
          >
            Request a new reset link
          </Link>
        ) : (
          <form
            className="dh-security-form"
            onSubmit={handleSubmit}
          >
            <div className="dh-security-field">
              <label htmlFor="new-password">
                New password
              </label>

              <div className="dh-security-password-input">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  minLength={8}
                  maxLength={72}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="dh-security-password-toggle"
                  aria-controls="new-password confirm-password"
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="dh-security-field">
              <label htmlFor="confirm-password">
                Confirm new password
              </label>

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) =>
                  setConfirmation(event.target.value)
                }
                maxLength={72}
                disabled={loading}
                required
              />
            </div>

            <div className="dh-security-requirements">
              <span className={validLength ? "is-met" : ""}>
                {validLength ? "\u2713" : "\u25CB"}
                {" "}8 or more characters, maximum 72 bytes
              </span>

              <span className={passwordsMatch ? "is-met" : ""}>
                {passwordsMatch ? "\u2713" : "\u25CB"}
                {" "}Passwords match
              </span>
            </div>

            {error && (
              <p className="dh-security-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary dh-security-action"
              disabled={
                loading ||
                !validLength ||
                !passwordsMatch
              }
            >
              {loading && (
                <span
                  className="dh-security-spinner"
                  aria-hidden="true"
                />
              )}

              {loading
                ? "Updating password..."
                : "Reset password"}
            </button>

            <p className="dh-security-note">
              For your security, resetting your password
              will invalidate your previous login sessions.
            </p>
          </form>
        )}

        <div className="dh-security-divider" />

        <Link to="/login" className="dh-security-link">
          &larr; Back to sign in
        </Link>
      </section>

      <footer className="dh-security-footer">
        Built for developers. Designed for what's next.
      </footer>
    </main>
  );
}
