import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  requestPasswordReset,
} from "../../utils/accountSecurityApi";

import "./AccountSecurity.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const lockRef = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (lockRef.current || submitted) return;

    lockRef.current = true;
    setSending(true);
    setError("");

    try {
      const result = await requestPasswordReset(email);

      if (!result.success) {
        throw new Error("Unable to request password reset.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err.status === 429
          ? "Too many requests. Please try again later."
          : "Unable to process your request. Please try again.",
      );
    } finally {
      lockRef.current = false;
      setSending(false);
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
        aria-labelledby="forgot-password-title"
        aria-busy={sending}
      >
        <div className={`dh-security-icon ${
          submitted ? "is-success" : ""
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
            {submitted ? (
              <>
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="m3 7 9 6 9-6" />
                <path d="m15 16 2 2 4-4" />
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

        <h1 id="forgot-password-title">
          {submitted
            ? "Check your email."
            : "Forgot your password?"}
        </h1>

        <p
          className="dh-security-description"
          role="status"
        >
          {submitted
            ? "If an eligible account exists with this email address, you will receive password reset instructions."
            : "Enter the email address associated with your account and we'll help you reset your password."}
        </p>

        {submitted ? (
          <>
            <div className="dh-security-info">
              Check your inbox and spam folder.
              Password reset links expire after 30 minutes.
            </div>

            <Link
              to="/login"
              className="btn btn-primary dh-security-action"
            >
              Return to sign in
            </Link>
          </>
        ) : (
          <form
            className="dh-security-form"
            onSubmit={handleSubmit}
          >
            <div className="dh-security-field">
              <label htmlFor="recovery-email">
                Email address
              </label>

              <input
                id="recovery-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                maxLength={254}
                disabled={sending}
                required
              />
            </div>

            {error && (
              <p className="dh-security-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary dh-security-action"
              disabled={sending}
            >
              {sending && (
                <span
                  className="dh-security-spinner"
                  aria-hidden="true"
                />
              )}

              {sending
                ? "Sending instructions..."
                : "Send reset instructions"}
            </button>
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
