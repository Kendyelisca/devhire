import { useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";

import {
  reportJob,
  REPORT_CATEGORIES,
} from "../utils/jobReportApi";

import "./ReportJob.css";

function ReportForm({ jobId, jobTitle }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const requestLock = useRef(false);

  const valid =
    REPORT_CATEGORIES.some(
      (item) => item.value === category,
    ) &&
    description.trim().length >= 10 &&
    description.trim().length <= 2000;

  function closeForm() {
    if (requestLock.current) return;

    setOpen(false);
    setCategory("");
    setDescription("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      requestLock.current ||
      !valid ||
      submitted
    ) {
      return;
    }

    requestLock.current = true;
    setSubmitting(true);
    setError("");

    try {
      await reportJob({
        jobId,
        category,
        description,
      });

      setSubmitted(true);
      setCategory("");
      setDescription("");
    } catch (err) {
      setError(
        err.message || "Unable to submit your report.",
      );
    } finally {
      requestLock.current = false;
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="dh-report-success" role="status">
        <span className="dh-report-success-icon">
          &#10003;
        </span>

        <div>
          <strong>Report submitted</strong>

          <p>
            Thank you for helping keep DevHire safe.
            Our administration team will review your report.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="dh-report-job">
      {!open ? (
        <button
          type="button"
          className="dh-report-trigger"
          onClick={() => setOpen(true)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 22V3" />
            <path d="M4 4h15l-3 5 3 5H4" />
          </svg>

          Report this vacancy
        </button>
      ) : (
        <form
          className="dh-report-form"
          onSubmit={handleSubmit}
        >
          <div className="dh-report-heading">
            <span className="dh-report-kicker">
              TRUST AND SAFETY
            </span>

            <h3>Report this vacancy</h3>

            <p>
              Help us maintain a safe and trustworthy
              recruitment community.
            </p>
          </div>

          <div className="dh-report-vacancy">
            <small>Vacancy being reported</small>
            <strong>{jobTitle || "Current vacancy"}</strong>
          </div>

          <fieldset disabled={submitting}>
            <legend>Reason for reporting</legend>

            <div className="dh-report-categories">
              {REPORT_CATEGORIES.map((item) => (
                <label
                  key={item.value}
                  className={
                    category === item.value
                      ? "dh-report-option is-selected"
                      : "dh-report-option"
                  }
                >
                  <input
                    type="radio"
                    name={`report-category-${jobId}`}
                    value={item.value}
                    checked={category === item.value}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                    required
                  />

                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <label className="dh-report-description">
              Additional details

              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                minLength={10}
                maxLength={2000}
                rows={5}
                required
                placeholder="Explain why you believe this vacancy should be reviewed..."
              />
            </label>

            <div className="dh-report-counter">
              {description.length}/2000 characters
            </div>
          </fieldset>

          <div className="dh-report-privacy">
            <strong>Your privacy matters.</strong>

            <p>
              Your identity is not shared with the
              employer through this reporting system.
              Avoid including passwords, financial
              information, or unnecessary personal data.
            </p>
          </div>

          {error && (
            <div className="dh-report-error" role="alert">
              {error}
            </div>
          )}

          <div className="dh-report-actions">
            <button
              type="button"
              className="dh-report-cancel"
              disabled={submitting}
              onClick={closeForm}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="dh-report-submit"
              disabled={!valid || submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit report"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function ReportJob({
  jobId,
  jobTitle,
}) {
  const { user } = useAuth();

  if (
    !user ||
    user.role !== "candidate" ||
    !jobId
  ) {
    return null;
  }

  return (
    <ReportForm
      key={`${user.id}:${jobId}`}
      jobId={jobId}
      jobTitle={jobTitle}
    />
  );
}
