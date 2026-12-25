import { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { TOKEN_KEY } from "../utils/api";

import {
  resendVerificationEmail,
} from "../utils/accountSecurityApi";

import "./EmailVerification.css";

const COOLDOWN_MS = 60_000;

function EmailIcon({ verified }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {verified ? (
        <>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m3 7 9 6 9-6" />
        </>
      )}
    </svg>
  );
}

function VerificationContent({
  user,
  sessionToken,
  variant,
}) {
  const { refreshCurrentUser } = useAuth();

  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const cooldownKey =
    `devhire-verification-cooldown:${user.id}`;

  const [deadline, setDeadline] = useState(() => {
    const value = Number(
      sessionStorage.getItem(cooldownKey),
    );

    return Number.isFinite(value)
      ? Math.min(value, Date.now() + COOLDOWN_MS)
      : 0;
  });

  const [now, setNow] = useState(Date.now);

  const lockRef = useRef(false);
  const mountedRef = useRef(false);

  const verified = Boolean(user.emailVerifiedAt);

  const remaining = Math.max(
    0,
    Math.ceil((deadline - now) / 1000),
  );

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (remaining <= 0) return;

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [remaining]);

  function isCurrentSession() {
    return (
      mountedRef.current &&
      localStorage.getItem(TOKEN_KEY) === sessionToken
    );
  }

  function startCooldown() {
    const nextDeadline = Date.now() + COOLDOWN_MS;

    sessionStorage.setItem(
      cooldownKey,
      String(nextDeadline),
    );

    setNow(Date.now());
    setDeadline(nextDeadline);
  }

  async function handleResend() {
    if (
      verified ||
      deadline > Date.now() ||
      lockRef.current ||
      !isCurrentSession()
    ) return;

    lockRef.current = true;

    setSending(true);
    setMessage("");
    setError("");

    try {
      const result = await resendVerificationEmail();

      if (!isCurrentSession()) return;

      if (!result.success) {
        throw new Error("Unable to request verification.");
      }

      startCooldown();

      setMessage(
        "If your account is eligible, a verification email will be generated. Check your inbox and spam folder.",
      );
    } catch (err) {
      if (!isCurrentSession()) return;

      if (err.status === 429) {
        startCooldown();
      }

      setError(
        err.status === 429
          ? "Too many requests. Please try again later."
          : err.status === 401
            ? "Your session has expired. Please sign in again."
            : "Unable to request verification right now. Please try again.",
      );
    } finally {
      lockRef.current = false;

      if (isCurrentSession()) {
        setSending(false);
      }
    }
  }

  async function handleRefresh() {
    if (lockRef.current || !isCurrentSession()) return;

    lockRef.current = true;

    setRefreshing(true);
    setError("");
    setMessage("");

    try {
      const updatedUser = await refreshCurrentUser();

      if (!isCurrentSession()) return;

      setMessage(
        updatedUser?.emailVerifiedAt
          ? "Your email address is verified."
          : "Your email address has not been verified yet.",
      );
    } catch {
      if (isCurrentSession()) {
        setError("Unable to refresh your account status.");
      }
    } finally {
      lockRef.current = false;

      if (isCurrentSession()) {
        setRefreshing(false);
      }
    }
  }

  if (variant === "banner" && verified) {
    return null;
  }

  return (
    <section
      className={`dh-email-verification is-${variant} ${
        verified ? "is-verified" : ""
      }`}
      aria-label="Email verification"
    >
      <div className="dh-email-verification-main">
        <div className="dh-email-verification-icon">
          <EmailIcon verified={verified} />
        </div>

        <div className="dh-email-verification-copy">
          <span className="dh-email-verification-kicker">
            ACCOUNT SECURITY
          </span>

          <h3>
            {verified
              ? "Email verified"
              : "Verify your email address"}
          </h3>

          <p>
            {verified
              ? "Your email address has been confirmed."
              : "Confirm your email to help keep your DevHire account secure."}
          </p>

          {variant === "settings" && (
            <span className="dh-email-verification-address">
              {user.email}
            </span>
          )}
        </div>

        {verified && (
          <span className="dh-email-verification-status">
            Verified
          </span>
        )}

        {!verified && (
          <div className="dh-email-verification-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                sending ||
                refreshing ||
                remaining > 0
              }
              onClick={handleResend}
            >
              {sending
                ? "Requesting..."
                : remaining > 0
                  ? `Resend in ${remaining}s`
                  : "Send verification email"}
            </button>

            {variant === "settings" && (
              <button
                type="button"
                className="btn btn-ghost"
                disabled={sending || refreshing}
                onClick={handleRefresh}
              >
                {refreshing
                  ? "Refreshing..."
                  : "Refresh status"}
              </button>
            )}
          </div>
        )}
      </div>

      {message && (
        <p
          className="dh-email-verification-message"
          role="status"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          className="dh-email-verification-error"
          role="alert"
        >
          {error}
        </p>
      )}
    </section>
  );
}

export default function EmailVerification({
  variant = "banner",
}) {
  const { user } = useAuth();

  const sessionToken = localStorage.getItem(TOKEN_KEY);

  if (
    !user ||
    !sessionToken ||
    !["candidate", "employer"].includes(user.role) ||
    user.emailVerifiedAt === undefined
  ) return null;

  return (
    <VerificationContent
      key={`${user.id}:${sessionToken}`}
      user={user}
      sessionToken={sessionToken}
      variant={variant}
    />
  );
}
