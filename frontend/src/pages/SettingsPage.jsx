import EmailVerification from "../components/EmailVerification";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";

import MainNavbar from "../components/MainNavbar";
import { useAuth } from "../context/AuthContext";
import { TOKEN_KEY } from "../utils/api";

import {
  getPresencePreference,
  updatePresencePreference,
} from "../utils/presenceApi";

import "./SettingsPage.css";

function SettingsContent({ user, sessionToken }) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const mountedRef = useRef(false);
  const saveLockRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPreference() {
      setLoading(true);
      setError("");
      setLoaded(false);

      try {
        const result = await getPresencePreference({
          signal: controller.signal,
        });

        if (
          controller.signal.aborted ||
          localStorage.getItem(TOKEN_KEY) !== sessionToken
        ) return;

        if (typeof result.showOnlineStatus !== "boolean") {
          throw new Error("Invalid preference response.");
        }

        setEnabled(result.showOnlineStatus);
        setLoaded(true);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message || "Unable to load your preferences.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPreference();

    return () => controller.abort();
  }, [sessionToken, reloadKey]);

  async function handleToggle() {
    if (
      !loaded ||
      loading ||
      saveLockRef.current ||
      localStorage.getItem(TOKEN_KEY) !== sessionToken
    ) return;

    saveLockRef.current = true;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updatePresencePreference(!enabled);

      if (
        !mountedRef.current ||
        localStorage.getItem(TOKEN_KEY) !== sessionToken
      ) return;

      if (typeof result.showOnlineStatus !== "boolean") {
        throw new Error("Invalid preference response.");
      }

      setEnabled(result.showOnlineStatus);
      setSuccess("Your privacy preference has been saved.");
    } catch (err) {
      if (
        mountedRef.current &&
        localStorage.getItem(TOKEN_KEY) === sessionToken
      ) {
        setError(
          err.message || "Unable to save your preference.",
        );

        setLoaded(false);
      }
    } finally {
      saveLockRef.current = false;

      if (mountedRef.current) {
        setSaving(false);
      }
    }
  }

  return (
    <div className="app">
      <MainNavbar />

      <main className="dh-settings-page">
        <Link
          className="dh-settings-back"
          to={user.role === "employer"
            ? "/employer"
            : "/applications"}
        >
          &larr; Back to workspace
        </Link>

        <header className="dh-settings-heading">
          <span className="section-kicker">
            YOUR WORKSPACE
          </span>

          <h1>Settings.</h1>

          <p>
            Manage your account and privacy preferences.
          </p>
        </header>

        <EmailVerification variant="settings" />

        <section className="dh-settings-card">
          <header className="dh-settings-card-header">
            <div className="dh-settings-icon">
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>

            <div>
              <h2>Privacy &amp; visibility</h2>
              <p>Control your presence on DevHire.</p>
            </div>
          </header>

          <div className="dh-settings-option">
            <div>
              <h3 id="presence-setting-label">
                Show online status
              </h3>

              <p id="presence-setting-description">
                Allow your conversation participants to see
                when you are online and when you were last active.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-labelledby="presence-setting-label"
              aria-describedby="presence-setting-description"
              disabled={loading || saving || !loaded}
              className={`dh-settings-switch ${
                enabled ? "is-enabled" : ""
              }`}
              onClick={handleToggle}
            >
              <span />
            </button>
          </div>

          <div
            className={`dh-settings-visibility ${
              loaded && enabled ? "is-visible" : ""
            }`}
            role="status"
          >
            <span className="dh-settings-status-dot" />

            {loading
              ? "Loading your preferences..."
              : saving
                ? "Saving your preference..."
                : !loaded
                  ? "Visibility preference unavailable."
                  : enabled
                    ? "Your online status is visible to conversation participants."
                    : "Your online status and last seen are hidden."}
          </div>

          {error && (
            <div className="dh-settings-error" role="alert">
              <p>{error}</p>

              <button
                type="button"
                className="btn btn-ghost"
                disabled={loading || saving}
                onClick={() => {
                  setSuccess("");
                  setReloadKey((value) => value + 1);
                }}
              >
                Try again
              </button>
            </div>
          )}

          {success && (
            <p className="dh-settings-success" role="status">
              {success}
            </p>
          )}

          <p className="dh-settings-note">
            Changing this preference does not affect your
            messages, applications or recruitment activities.
          </p>
        </section>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const sessionToken = localStorage.getItem(TOKEN_KEY);

  if (!user || !sessionToken) {
    return <Navigate to="/login" replace />;
  }

  if (!["candidate", "employer"].includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <SettingsContent
      key={`${user.id}:${sessionToken}`}
      user={user}
      sessionToken={sessionToken}
    />
  );
}
