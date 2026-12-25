import { useRef, useState } from "react";

import {
  updateAdminAccountStatus,
} from "../../utils/adminApi";

import "./AdminAccountControls.css";

export default function AdminAccountControls({
  user,
  onUpdated,
}) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestLock = useRef(false);

  const nextStatus = !user.isActive;

  const action = nextStatus
    ? "Reactivate"
    : "Suspend";

  const validReason =
    reason.trim().length >= 5 &&
    reason.trim().length <= 500;

  if (user.role === "ADMIN") {
    return (
      <div className="dh-account-protected">
        <strong>Protected administrator account</strong>
        <p>
          Administrator accounts cannot be suspended
          or reactivated through this interface.
        </p>
      </div>
    );
  }

  function openConfirmation() {
    setReason("");
    setError("");
    setSuccess("");
    setConfirming(true);
  }

  function cancelConfirmation() {
    if (requestLock.current) return;

    setConfirming(false);
    setReason("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !confirming ||
      !validReason ||
      requestLock.current
    ) {
      return;
    }

    requestLock.current = true;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateAdminAccountStatus(
        user.id,
        {
          isActive: nextStatus,
          reason,
        },
      );

      onUpdated(result.user);

      setConfirming(false);
      setReason("");

      setSuccess(
        result.message ||
          "Account status updated successfully.",
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to update account status.",
      );
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  return (
    <section
      className="dh-account-controls"
      aria-labelledby="dh-account-controls-title"
    >
      <div className="dh-account-heading">
        <span className="dh-users-kicker">
          ADMINISTRATIVE ACTIONS
        </span>

        <h3 id="dh-account-controls-title">
          Account management
        </h3>

        <p>
          Manage this user's access to DevHire.
        </p>
      </div>

      <div className="dh-account-action-card">
        <div className="dh-account-action-header">
          <div
            className={`dh-account-icon ${
              user.isActive
                ? "is-danger"
                : "is-success"
            }`}
          >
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
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />

              {user.isActive ? (
                <>
                  <path d="M12 8v4" />
                  <path d="M12 16h.01" />
                </>
              ) : (
                <path d="m9 12 2 2 4-4" />
              )}
            </svg>
          </div>

          <div>
            <h4>{action} account</h4>

            <p>
              {user.isActive
                ? "Block authentication and revoke existing sessions."
                : "Restore account access. The user must sign in again."}
            </p>
          </div>
        </div>

        {!confirming ? (
          <button
            type="button"
            className={`dh-account-action-button ${
              user.isActive
                ? "is-danger"
                : "is-success"
            }`}
            onClick={openConfirmation}
          >
            {action} account
          </button>
        ) : (
          <form
            className="dh-account-confirmation"
            onSubmit={handleSubmit}
            aria-busy={saving}
          >
            <h4>
              Confirm {action.toLowerCase()} action
            </h4>

            <p>
              You are about to {action.toLowerCase()}{" "}
              the account belonging to{" "}
              <strong>{user.name}</strong>.
            </p>

            <label>
              Administrative reason

              <textarea
                value={reason}
                onChange={(event) =>
                  setReason(event.target.value)
                }
                placeholder="Explain why this action is necessary..."
                rows={4}
                minLength={5}
                maxLength={500}
                disabled={saving}
                required
              />
            </label>

            <small className="dh-account-counter">
              {reason.length}/500 characters
            </small>

            <div className="dh-account-buttons">
              <button
                type="button"
                className="dh-users-button"
                onClick={cancelConfirmation}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={`dh-account-action-button ${
                  user.isActive
                    ? "is-danger"
                    : "is-success"
                }`}
                disabled={saving || !validReason}
              >
                {saving
                  ? "Updating account..."
                  : `Confirm ${action.toLowerCase()}`}
              </button>
            </div>
          </form>
        )}

        {error && (
          <div
            className="dh-account-message is-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="dh-account-message is-success"
            role="status"
          >
            {success}
          </div>
        )}
      </div>

      <p className="dh-account-audit-note">
        All account status changes are recorded in
        the administrative audit log. Account data
        is preserved.
      </p>
    </section>
  );
}
