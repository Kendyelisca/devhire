import { useEffect, useRef, useState } from "react";

import {
  getAdminJobs,
  getAdminJobDetails,
  updateAdminJobModeration,
} from "../../utils/adminApi";

import "./AdminJobs.css";

const INITIAL_FILTERS = {
  search: "",
  status: "",
  moderationStatus: "",
  employerStatus: "",
  page: 1,
};

const JOB_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "ARCHIVED",
];

function formatDate(value) {
  if (!value) return "Not set";

  return new Date(value).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
}

function StatusBadge({ value }) {
  return (
    <span
      className={`dh-job-badge dh-job-badge--${value.toLowerCase()}`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="dh-job-metric">
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );
}

function ModerationControls({ job, onUpdated }) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestLock = useRef(false);

  const blocked = job.moderationStatus === "BLOCKED";
  const action = blocked ? "Restore" : "Block";
  const nextStatus = blocked ? "ALLOWED" : "BLOCKED";

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      requestLock.current ||
      reason.trim().length < 5 ||
      reason.trim().length > 500
    ) {
      return;
    }

    requestLock.current = true;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateAdminJobModeration(
        job.id,
        {
          moderationStatus: nextStatus,
          reason,
        },
      );

      setConfirming(false);
      setReason("");
      setSuccess(result.message);

      onUpdated(result);
    } catch (err) {
      setError(
        err.message || "Unable to update moderation.",
      );
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="dh-job-moderation">
      <div className="dh-job-section-heading">
        <div>
          <span className="dh-job-kicker">
            ADMINISTRATIVE MODERATION
          </span>

          <h3>{action} vacancy</h3>

          <p>
            {blocked
              ? "Remove administrative restrictions. Normal publication rules will still apply."
              : "Hide this vacancy from public listings and prevent new applications without deleting recruitment history."}
          </p>
        </div>

        {!confirming && (
          <button
            type="button"
            className={`dh-job-button ${
              blocked
                ? "dh-job-button--success"
                : "dh-job-button--danger"
            }`}
            onClick={() => {
              setConfirming(true);
              setError("");
              setSuccess("");
            }}
          >
            {action} vacancy
          </button>
        )}
      </div>

      {confirming && (
        <form
          className="dh-job-confirmation"
          onSubmit={handleSubmit}
        >
          <label htmlFor={`reason-${job.id}`}>
            Moderation reason
          </label>

          <textarea
            id={`reason-${job.id}`}
            value={reason}
            onChange={(event) =>
              setReason(event.target.value)
            }
            minLength={5}
            maxLength={500}
            required
            disabled={saving}
            rows={4}
            placeholder="Explain why this moderation action is necessary..."
          />

          <span className="dh-job-counter">
            {reason.length}/500 characters
          </span>

          <div className="dh-job-actions">
            <button
              type="button"
              className="dh-job-button"
              disabled={saving}
              onClick={() => {
                setConfirming(false);
                setReason("");
                setError("");
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={`dh-job-button ${
                blocked
                  ? "dh-job-button--success"
                  : "dh-job-button--danger"
              }`}
              disabled={
                saving || reason.trim().length < 5
              }
            >
              {saving
                ? "Processing..."
                : `Confirm ${action.toLowerCase()}`}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="dh-job-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="dh-job-success" role="status">
          {success}
        </p>
      )}

      <small>
        Every moderation action is recorded in the
        administrative audit log.
      </small>
    </section>
  );
}

function JobDetails({ jobId, onClose, onUpdated }) {
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getAdminJobDetails(jobId, {
      signal: controller.signal,
    })
      .then((result) => {
        if (active) {
          setJob(result);
          setError("");
        }
      })
      .catch((err) => {
        if (active && err.name !== "AbortError") {
          setError(
            err.message || "Unable to load job details.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [jobId, retryKey]);

  function refreshDetails() {
    setLoading(true);
    setError("");
    setRetryKey((current) => current + 1);
  }

  return (
    <section
      className="dh-job-panel dh-job-details"
      aria-labelledby="dh-job-details-heading"
    >
      <div className="dh-job-section-heading">
        <div>
          <span className="dh-job-kicker">
            VACANCY INSPECTION
          </span>

          <h2 id="dh-job-details-heading">
            Job details
          </h2>
        </div>

        <button
          className="dh-job-button"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      {loading && <p>Loading job details...</p>}

      {error && (
        <div className="dh-job-error" role="alert">
          <p>{error}</p>
          <button
            className="dh-job-button"
            onClick={refreshDetails}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && job && (
        <>
          <div className="dh-job-profile">
            <div className="dh-job-avatar">
              {job.title.slice(0, 1).toUpperCase()}
            </div>

            <div>
              <h2>{job.title}</h2>
              <p>{job.employer.companyName}</p>
              <p>{job.location || "Location not specified"}</p>
            </div>

            <div className="dh-job-badges">
              <StatusBadge value={job.status} />
              <StatusBadge value={job.moderationStatus} />
              <StatusBadge
                value={
                  job.publiclyAvailable
                    ? "VISIBLE"
                    : "HIDDEN"
                }
              />
            </div>
          </div>

          <div className="dh-job-metrics">
            <MetricCard
              label="Applications"
              value={job.statistics.applications.total}
            />
            <MetricCard
              label="Shortlisted"
              value={job.statistics.applications.shortlisted}
            />
            <MetricCard
              label="Hired"
              value={job.statistics.applications.hired}
            />
            <MetricCard
              label="Saved jobs"
              value={job.statistics.savedJobs}
            />
          </div>

          <dl className="dh-job-information">
            {[
              ["Job ID", job.id],
              ["Employer", job.employer.companyName],
              ["Owner", job.employer.user.name],
              ["Owner email", job.employer.user.email],
              [
                "Employer account",
                job.employer.user.isActive
                  ? "Enabled"
                  : "Suspended",
              ],
              ["Employment type", job.employmentType],
              ["Workplace type", job.workplaceType],
              ["Experience level", job.experienceLevel],
              [
                "Salary",
                job.salaryDisplay ||
                  (
                    job.salaryMin != null ||
                    job.salaryMax != null
                      ? `${job.currency} ${job.salaryMin ?? "Not set"} - ${job.salaryMax ?? "Not set"}`
                      : "Not specified"
                  ),
              ],
              ["Created", formatDate(job.createdAt)],
              ["Published", formatDate(job.publishedAt)],
              ["Expires", formatDate(job.expiresAt)],
              ["Last moderated", formatDate(job.moderatedAt)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "Not specified"}</dd>
              </div>
            ))}
          </dl>

          <div className="dh-job-text-section">
            <h3>Description</h3>
            <p>{job.description || "No description."}</p>
          </div>

          <div className="dh-job-text-section">
            <h3>Requirements</h3>
            <p>{job.requirements || "No requirements specified."}</p>
          </div>

          <div className="dh-job-text-section">
            <h3>Responsibilities</h3>

            {job.responsibilities?.length ? (
              <ul>
                {job.responsibilities.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>No responsibilities specified.</p>
            )}
          </div>

          <div className="dh-job-text-section">
            <h3>Skills and tags</h3>

            <div className="dh-job-badges">
              {job.tags?.length ? (
                job.tags.map((tag, index) => (
                  <span
                    className="dh-job-tag"
                    key={index}
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <p>No tags specified.</p>
              )}
            </div>
          </div>

          <div className="dh-job-text-section">
            <h3>Application breakdown</h3>

            <div className="dh-job-distribution">
              {Object.entries(job.statistics.applications)
                .filter(([key]) => key !== "total")
                .map(([key, value]) => (
                  <div
                    className="dh-job-distribution-item"
                    key={key}
                  >
                    <div>
                      <span>{key}</span>
                      <strong>{value}</strong>
                    </div>

                    <div className="dh-job-track">
                      <span
                        style={{
                          width: `${
                            job.statistics.applications.total
                              ? (value /
                                  job.statistics.applications.total) *
                                100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {job.latestModeration && (
            <div className="dh-job-audit">
              <span className="dh-job-kicker">
                LATEST MODERATION ACTION
              </span>

              <h3>
                {job.latestModeration.action.replaceAll("_", " ")}
              </h3>

              <p>{job.latestModeration.reason}</p>

              <small>
                {job.latestModeration.actorName}
                {" - "}
                {formatDate(job.latestModeration.createdAt)}
              </small>
            </div>
          )}

          <ModerationControls
            job={job}
            onUpdated={() => {
              refreshDetails();
              onUpdated();
            }}
          />
        </>
      )}
    </section>
  );
}

export default function AdminJobs() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const timeout = setTimeout(async () => {
      try {
        const data = await getAdminJobs({
          ...filters,
          limit: 20,
          signal: controller.signal,
        });

        if (active) {
          setResult(data);
          setError("");
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(
            err.message || "Unable to load jobs.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [filters, refreshKey]);

  function prepareRequest() {
    setLoading(true);
    setError("");
    setResult(null);
  }

  function updateFilter(key, value) {
    prepareRequest();
    setSelectedId(null);

    setFilters((current) => ({
      ...current,
      [key]: value,
      page: 1,
    }));
  }

  function refresh() {
    prepareRequest();
    setRefreshKey((current) => current + 1);
  }

  function changePage(page) {
    if (page < 1 || page > 10000) return;

    prepareRequest();
    setSelectedId(null);

    setFilters((current) => ({
      ...current,
      page,
    }));
  }

  const summary = result?.summary;
  const pagination = result?.pagination;

  return (
    <div className="dh-admin-jobs">
      <div className="dh-job-section-heading">
        <div>
          <span className="dh-job-kicker">
            RECRUITMENT INTEGRITY
          </span>
          <h2>Job moderation directory</h2>
          <p>
            Inspect vacancies and maintain platform quality.
          </p>
        </div>

        <button
          className="dh-job-button"
          onClick={refresh}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {summary && (
        <div className="dh-job-metrics">
          <MetricCard
            label="Total vacancies"
            value={summary.registered}
          />
          <MetricCard
            label="Published"
            value={summary.published}
          />
          <MetricCard
            label="Publicly available"
            value={summary.available}
          />
          <MetricCard
            label="Blocked"
            value={summary.blocked}
          />
          <MetricCard
            label="Archived"
            value={summary.archived}
          />
        </div>
      )}

      <section className="dh-job-panel">
        <div className="dh-job-filters">
          <label className="dh-job-search">
            Search vacancies
            <input
              type="search"
              value={filters.search}
              maxLength={120}
              placeholder="Job title or company..."
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
            />
          </label>

          <label>
            Publication
            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter("status", event.target.value)
              }
            >
              <option value="">All statuses</option>

              {JOB_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label>
            Moderation
            <select
              value={filters.moderationStatus}
              onChange={(event) =>
                updateFilter(
                  "moderationStatus",
                  event.target.value,
                )
              }
            >
              <option value="">All statuses</option>
              <option value="ALLOWED">Allowed</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </label>

          <label>
            Employer
            <select
              value={filters.employerStatus}
              onChange={(event) =>
                updateFilter(
                  "employerStatus",
                  event.target.value,
                )
              }
            >
              <option value="">All employers</option>
              <option value="active">Enabled</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>

          <button
            className="dh-job-button"
            onClick={() => {
              prepareRequest();
              setSelectedId(null);
              setFilters({ ...INITIAL_FILTERS });
            }}
          >
            Reset
          </button>
        </div>

        {loading && (
          <div className="dh-job-empty">
            Loading vacancies...
          </div>
        )}

        {error && (
          <div className="dh-job-error" role="alert">
            <p>{error}</p>
            <button
              className="dh-job-button"
              onClick={refresh}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && result && (
          <>
            <p className="dh-job-result-count">
              {pagination.total} matching vacancies
            </p>

            {!result.jobs.length ? (
              <div className="dh-job-empty">
                No matching vacancies found.
              </div>
            ) : (
              <div className="dh-job-table-wrapper">
                <table className="dh-job-table">
                  <thead>
                    <tr>
                      <th>Vacancy</th>
                      <th>Publication</th>
                      <th>Moderation</th>
                      <th>Employer</th>
                      <th>Applications</th>
                      <th>Saved</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {result.jobs.map((job) => (
                      <tr
                        key={job.id}
                        className={
                          selectedId === job.id
                            ? "dh-job-selected"
                            : ""
                        }
                      >
                        <td>
                          <strong>{job.title}</strong>
                          <small>
                            {job.employer.companyName}
                          </small>
                        </td>

                        <td>
                          <StatusBadge value={job.status} />
                        </td>

                        <td>
                          <StatusBadge
                            value={job.moderationStatus}
                          />
                        </td>

                        <td>
                          <StatusBadge
                            value={
                              job.employer.user.isActive
                                ? "ENABLED"
                                : "SUSPENDED"
                            }
                          />
                        </td>

                        <td>{job._count.applications}</td>
                        <td>{job._count.savedBy}</td>
                        <td>{formatDate(job.createdAt)}</td>

                        <td>
                          <button
                            className="dh-job-button"
                            onClick={() =>
                              setSelectedId(job.id)
                            }
                          >
                            View details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="dh-job-pagination">
              <span>
                Page {pagination.page} of{" "}
                {Math.max(1, pagination.totalPages)}
              </span>

              <div className="dh-job-actions">
                <button
                  className="dh-job-button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() =>
                    changePage(pagination.page - 1)
                  }
                >
                  Previous
                </button>

                <button
                  className="dh-job-button"
                  disabled={
                    !pagination.hasNextPage ||
                    pagination.page >= 10000
                  }
                  onClick={() =>
                    changePage(pagination.page + 1)
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {selectedId && (
        <JobDetails
          key={selectedId}
          jobId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={refresh}
        />
      )}
    </div>
  );
}
