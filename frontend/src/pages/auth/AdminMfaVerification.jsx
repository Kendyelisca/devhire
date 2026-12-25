import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";

import "./AdminMfaVerification.css";

export default function AdminMfaVerification({
  challenge,
  onCancel,
  onComplete,
}) {
  const { verifyAdminMfa, completeAdminMfa } = useAuth();

  const [method, setMethod] = useState("totp");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [now, setNow] = useState(Date.now());

  const requestLock = useRef(false);
  const active = useRef(true);

  const enrolling = challenge.enrollmentRequired === true;

  useEffect(() => {
    active.current = true;

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      active.current = false;
      window.clearInterval(timer);
    };
  }, []);

  const remaining = Math.max(
    0,
    Math.ceil(
      (Date.parse(challenge.expiresAt) - now) / 1000,
    ),
  );

  const expired = !Number.isFinite(remaining) || remaining === 0;

  const validCode = method === "totp"
    ? /^\d{6}$/.test(code)
    : /^[A-Fa-f0-9]{32}$/.test(
        code.replace(/[\s-]/g, ""),
      );

  const timeLabel = `${Math.floor(remaining / 60)}:${String(
    remaining % 60,
  ).padStart(2, "0")}`;

  function finish(data) {
    const user = completeAdminMfa(data);
    onComplete(user);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      requestLock.current ||
      expired ||
      !validCode
    ) {
      return;
    }

    requestLock.current = true;
    setBusy(true);
    setError("");

    try {
      const data = await verifyAdminMfa({
        challengeToken: challenge.challengeToken,
        method,
        code,
      });

      if (!active.current) return;

      setCode("");

      if (data.enrolled && data.recoveryCodes?.length) {
        setVerified(data);
      } else {
        finish(data);
      }
    } catch (err) {
      if (active.current) {
        setError(
          err.message || "Verification failed. Please try again.",
        );
        setCode("");
      }
    } finally {
      requestLock.current = false;

      if (active.current) {
        setBusy(false);
      }
    }
  }

  function downloadRecoveryCodes() {
    if (!verified?.recoveryCodes?.length) return;

    const content = [
      "DEVHIRE ADMINISTRATOR RECOVERY CODES",
      "",
      "Keep these codes private and store them securely.",
      "Each code can only be used once.",
      "",
      ...verified.recoveryCodes,
    ].join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "devhire-recovery-codes.txt";
    link.click();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function switchMethod() {
    setMethod(
      method === "totp" ? "recovery" : "totp",
    );
    setCode("");
    setError("");
  }

  if (verified) {
    return (
      <section className="dh-mfa-panel">
        <span className="dh-mfa-kicker">
          ACCOUNT PROTECTED
        </span>

        <h2>Save your recovery codes.</h2>

        <p>
          Multi-factor authentication is now enabled.
          Keep these emergency codes somewhere safe.
          They will only be displayed once.
        </p>

        <div className="dh-mfa-recovery-grid">
          {verified.recoveryCodes.map((value) => (
            <code key={value}>{value}</code>
          ))}
        </div>

        <button
          type="button"
          className="dh-mfa-secondary"
          onClick={downloadRecoveryCodes}
        >
          Download recovery codes
        </button>

        <label className="dh-mfa-confirm">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) =>
              setConfirmed(event.target.checked)
            }
          />
          I have stored my recovery codes securely.
        </label>

        <button
          type="button"
          className="dh-mfa-primary"
          disabled={!confirmed}
          onClick={() => {
            try {
              finish(verified);
            } catch (err) {
              setError(err.message);
            }
          }}
        >
          Continue to administration
        </button>

        {error && (
          <p role="alert" className="dh-mfa-error">
            {error}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="dh-mfa-panel">
      <div className="dh-mfa-icon" aria-hidden="true">
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </div>

      <span className="dh-mfa-kicker">
        SECURE ADMINISTRATOR ACCESS
      </span>

      <h2>
        {enrolling
          ? "Secure your account."
          : "Verify your identity."}
      </h2>

      <p>
        {enrolling
          ? "Use the authenticator configured through authorized administrator provisioning, then enter your six-digit code."
          : method === "totp"
            ? "Enter the six-digit code from your authenticator app."
            : "Enter one of your unused emergency recovery codes."}
      </p>

      {enrolling && !expired && (
        <div className="dh-mfa-enrollment">
          {challenge.enrollment?.qrCode?.startsWith(
            "data:image/png;base64,",
          ) && (
            <img
              src={challenge.enrollment.qrCode}
              alt="Authenticator enrollment QR code"
              width="200"
              height="200"
            />
          )}

          <details>
            <summary>Enter setup key manually</summary>
            <code className="dh-mfa-secret">
              {challenge.enrollment?.secret}
            </code>
          </details>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label htmlFor="dh-mfa-code">
          {method === "totp"
            ? "Verification code"
            : "Recovery code"}
        </label>

        <input
          id="dh-mfa-code"
          className={
            method === "totp"
              ? "dh-mfa-code"
              : "dh-mfa-code dh-mfa-recovery-input"
          }
          type="text"
          inputMode={
            method === "totp" ? "numeric" : "text"
          }
          autoComplete={
            method === "totp" ? "one-time-code" : "off"
          }
          autoCapitalize="off"
          spellCheck={false}
          placeholder={
            method === "totp" ? "000000" : "Recovery code"
          }
          maxLength={method === "totp" ? 6 : 80}
          value={code}
          disabled={busy || expired}
          onChange={(event) => {
            const value = event.target.value;

            setCode(
              method === "totp"
                ? value.replace(/\D/g, "").slice(0, 6)
                : value,
            );
          }}
          autoFocus
        />

        {error && (
          <p role="alert" className="dh-mfa-error">
            {error}
          </p>
        )}

        <p className="dh-mfa-expiration">
          {expired
            ? "Challenge expired. Please sign in again."
            : `Verification expires in ${timeLabel}`}
        </p>

        <button
          type="submit"
          className="dh-mfa-primary"
          disabled={busy || expired || !validCode}
        >
          {busy
            ? "Verifying..."
            : enrolling
              ? "Activate MFA"
              : "Verify and continue"}
        </button>
      </form>

      {!enrolling && !expired && (
        <button
          type="button"
          className="dh-mfa-link"
          disabled={busy}
          onClick={switchMethod}
        >
          {method === "totp"
            ? "Use a recovery code instead"
            : "Use authenticator code instead"}
        </button>
      )}

      <button
        type="button"
        className="dh-mfa-secondary"
        disabled={busy}
        onClick={onCancel}
      >
        Back to sign in
      </button>

      <footer className="dh-mfa-footer">
        DevHire Administration - Protected access
      </footer>
    </section>
  );
}
