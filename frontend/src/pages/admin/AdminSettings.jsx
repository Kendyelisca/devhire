import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import "./AdminSettings.css";

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not available";
}

const PERMISSIONS = [
  ["Platform analytics", "Monitor platform-wide statistics."],
  ["User management", "Review registered user accounts."],
  ["Account moderation", "Suspend and reactivate eligible accounts."],
  ["Employer management", "Monitor companies and recruitment activity."],
  ["Vacancy moderation", "Block and restore reported vacancies."],
  ["Report investigations", "Investigate and resolve community reports."],
  ["Application monitoring", "Review recruitment activity without changing hiring decisions."],
  ["Audit logs", "Review recorded administrative actions."],
];

export default function AdminSettings({ admin }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign out.");
      setSigningOut(false);
    }
  }

  return (
    <div className="dh-admin-settings">
      <section className="dh-settings-panel">
        <div className="dh-settings-heading">
          <div>
            <h2>Administrator profile</h2>
            <p>Your authenticated administrative identity.</p>
          </div>

          <span className="dh-settings-role">
            Administrator
          </span>
        </div>

        <div className="dh-settings-profile">
          <div className="dh-settings-avatar">
            {admin.name?.charAt(0).toUpperCase() || "A"}
          </div>

          <div>
            <h2>{admin.name}</h2>
            <p>{admin.email}</p>

            <span className="dh-settings-active">
              Authorized administrator
            </span>
          </div>
        </div>

        <dl className="dh-settings-details">
          <div>
            <dt>Full name</dt>
            <dd>{admin.name}</dd>
          </div>

          <div>
            <dt>Email address</dt>
            <dd>{admin.email}</dd>
          </div>

          <div>
            <dt>Account ID</dt>
            <dd>{admin.id}</dd>
          </div>

          <div>
            <dt>Account role</dt>
            <dd>{admin.role}</dd>
          </div>

          <div>
            <dt>Account created</dt>
            <dd>{formatDate(admin.createdAt)}</dd>
          </div>

          <div>
            <dt>Email verification</dt>
            <dd>
              {admin.emailVerifiedAt
                ? "Verified"
                : "Not verified or unavailable"}
            </dd>
          </div>
        </dl>

        <div className="dh-settings-notice">
          Administrator accounts are provisioned through a
          controlled backend process. Role changes and
          administrative account creation are not available
          through this dashboard.
        </div>
      </section>

      <section className="dh-settings-panel">
        <div className="dh-settings-heading">
          <div>
            <h2>Account security</h2>
            <p>Administrative authentication and access controls.</p>
          </div>
        </div>

        <div className="dh-settings-security-list">
          <article>
            <div>
              <h3>Administrative authorization</h3>
              <p>
                Administrative endpoints require an authorized
                administrator account.
              </p>
            </div>

            <span className="dh-settings-active">
              Authorized
            </span>
          </article>

          <article>
            <div>
              <h3>Account protection</h3>
              <p>
                Administrative accounts cannot be suspended
                through standard account moderation.
              </p>
            </div>

            <span className="dh-settings-active">
              Protected
            </span>
          </article>

          <article>
            <div>
              <h3>Administrative audit trail</h3>
              <p>
                Supported moderation actions are recorded
                with administrator identity and reason.
              </p>
            </div>

            <span className="dh-settings-active">
              Enabled
            </span>
          </article>

          <article>
            <div>
              <h3>Multi-factor authentication</h3>
              <p>
                {admin?.mfaEnabled === true
                  ? "Your account is protected by mandatory two-step verification using an authenticator app or emergency recovery code."
                  : "Multi-factor authentication status could not be confirmed."}
              </p>
            </div>

            <span
              className="dh-settings-pending"
              style={
                admin?.mfaEnabled === true
                  ? {
                      color: "#86efac",
                      background: "rgba(34, 197, 94, 0.1)",
                      borderColor: "rgba(34, 197, 94, 0.2)",
                    }
                  : undefined
              }
            >
              {admin?.mfaEnabled === true
                ? "Enabled"
                : "Unconfirmed"}
            </span>
          </article>

          <article>
            <div>
              <h3>Password management</h3>
              <p>
                Administrative password changes require a
                controlled account maintenance procedure.
              </p>
            </div>

            <span className="dh-settings-neutral">
              Restricted
            </span>
          </article>
        </div>
      </section>

      <section className="dh-settings-panel">
        <div className="dh-settings-heading">
          <div>
            <h2>Administrative permissions</h2>
            <p>
              Capabilities available to your administrator role.
            </p>
          </div>
        </div>

        <div className="dh-settings-permissions">
          {PERMISSIONS.map(([title, description]) => (
            <article key={title}>
              <span
                className="dh-settings-permission-icon"
                aria-hidden="true"
              >
                &#10003;
              </span>

              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="dh-settings-panel">
        <div className="dh-settings-heading">
          <div>
            <h2>Current session</h2>
            <p>Manage your current administrative session.</p>
          </div>

          <span className="dh-settings-active">
            Authenticated
          </span>
        </div>

        <div className="dh-settings-session">
          <div>
            <h3>Administrative workspace</h3>
            <p>
              Sign out when you finish managing the platform,
              especially on shared devices.
            </p>
          </div>

          {!confirmLogout && (
            <button
              type="button"
              className="dh-settings-danger"
              onClick={() => setConfirmLogout(true)}
            >
              Sign out
            </button>
          )}
        </div>

        {confirmLogout && (
          <div className="dh-settings-confirmation">
            <h3>Sign out of your administrator account?</h3>

            <p>
              You will need to authenticate again to access
              the administrative workspace.
            </p>

            <div className="dh-settings-actions">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => {
                  setConfirmLogout(false);
                  setError("");
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="dh-settings-danger"
                disabled={signingOut}
                onClick={handleLogout}
              >
                {signingOut ? "Signing out..." : "Confirm sign out"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="dh-settings-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
