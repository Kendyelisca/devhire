import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../../App.css";

import {
  getEmployerJobs,
  getJobStatus,
  getJobStatusLabel,
  updateJobStatus,
} from "../../utils/jobApi";

const filters = [
  { value: "ALL", label: "All jobs" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "CLOSED", label: "Closed" },
  { value: "EXPIRED", label: "Expired" },
];

const statistics = [
  {
    status: "PUBLISHED",
    label: "Published",
    description: "Accepting applications",
    icon: "briefcase",
  },
  {
    status: "DRAFT",
    label: "Drafts",
    description: "Not yet published",
    icon: "file",
  },
  {
    status: "CLOSED",
    label: "Closed",
    description: "No longer accepting applications",
    icon: "lock",
  },
  {
    status: "EXPIRED",
    label: "Expired",
    description: "Application deadline passed",
    icon: "clock",
  },
];

function JobIcon({ name }) {
  const paths = {
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M3 13h18" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="11" width="16" height="11" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    edit: (
      <>
        <path d="m16 3 5 5-12 12-6 1 1-6z" />
        <path d="m13 6 5 5" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M21 3l-11 11" />
        <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" />
      </>
    ),
    archive: (
      <>
        <rect x="3" y="3" width="18" height="5" rx="1" />
        <path d="M5 8v12h14V8M10 12h4" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
  };

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.briefcase}
    </svg>
  );
}

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getErrorMessage(error, fallback) {
  if (error?.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (error?.status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (error?.status === 409) {
    return (
      error.message ||
      "This vacancy has changed. Refresh your jobs and try again."
    );
  }

  return error?.message || fallback;
}

export default function ManageJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const actionLock = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      setLoading(true);
      setLoadError("");

      try {
        const data = await getEmployerJobs();

        if (active) {
          setJobs(data);
          setNow(Date.now());
        }
      } catch (error) {
        if (active) {
          setLoadError(
            getErrorMessage(error, "Unable to load your jobs."),
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, [reloadVersion]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 15000);

    function refreshClock() {
      setNow(Date.now());
    }

    window.addEventListener("focus", refreshClock);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshClock);
    };
  }, []);

  const counts = {
    ALL: jobs.length,
    PUBLISHED: 0,
    DRAFT: 0,
    CLOSED: 0,
    EXPIRED: 0,
  };

  for (const job of jobs) {
    const status = getJobStatus(job, now);

    if (
      status !== "ALL" &&
      Object.hasOwn(counts, status)
    ) {
      counts[status]++;
    }
  }

  const searchTerms = search
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const visibleJobs = jobs.filter((job) => {
    const status = getJobStatus(job, now);

    if (filter !== "ALL" && status !== filter) {
      return false;
    }

    const searchableText = [
      job.role,
      job.company,
      job.location,
      job.geographicLocation,
      job.type,
      job.experienceLevel,
      ...(job.tags || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchTerms.every((term) =>
      searchableText.includes(term),
    );
  });

  function refreshJobs() {
    if (actionLock.current || loading) return;

    setActionError("");
    setNotice("");
    setReloadVersion((current) => current + 1);
  }

  async function handleStatusChange(job, targetStatus) {
    if (actionLock.current || loading || loadError) {
      return;
    }

    const currentStatus = getJobStatus(job);

    const confirmations = {
      PUBLISHED:
        `Publish "${job.role}" and make it available to developers?`,
      CLOSED:
        `Close "${job.role}"? It will stop accepting applications.`,
      ARCHIVED:
        `Archive "${job.role}"? It will be removed from your active workspace. Existing applications and records will be preserved. Archived vacancies cannot be reopened.`,
    };

    if (!confirmations[targetStatus]) {
      return;
    }

    if (
      targetStatus === "PUBLISHED" &&
      job.expiresAt &&
      new Date(job.expiresAt).getTime() <= Date.now()
    ) {
      setActionError(
        "Update or remove the expired application deadline before publishing this vacancy.",
      );

      return;
    }

    if (
      targetStatus === "PUBLISHED" &&
      !["DRAFT", "CLOSED"].includes(currentStatus)
    ) {
      return;
    }

    if (
      targetStatus === "CLOSED" &&
      !["PUBLISHED", "EXPIRED"].includes(currentStatus)
    ) {
      return;
    }

    if (
      targetStatus === "ARCHIVED" &&
      !["DRAFT", "PUBLISHED", "CLOSED", "EXPIRED"].includes(
        currentStatus,
      )
    ) {
      return;
    }

    if (!window.confirm(confirmations[targetStatus])) {
      return;
    }

    actionLock.current = true;

    setPendingAction({
      jobId: job.id,
      status: targetStatus,
    });

    setActionError("");
    setNotice("");

    try {
      const updatedJob = await updateJobStatus(
        job.id,
        targetStatus,
      );

      setJobs((currentJobs) =>
        targetStatus === "ARCHIVED"
          ? currentJobs.filter((item) => item.id !== job.id)
          : currentJobs.map((item) =>
              item.id === job.id
                ? { ...item, ...updatedJob }
                : item,
            ),
      );

      setNow(Date.now());

      const messages = {
        PUBLISHED: "Vacancy published successfully.",
        CLOSED: "Vacancy closed successfully.",
        ARCHIVED: "Vacancy archived successfully.",
      };

      setNotice(messages[targetStatus]);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Unable to update the vacancy. Please try again.",
        ),
      );
    } finally {
      actionLock.current = false;
      setPendingAction(null);
    }
  }

  function actionLabel(jobId, status, fallback) {
    if (
      pendingAction?.jobId === jobId &&
      pendingAction?.status === status
    ) {
      const labels = {
        PUBLISHED: "Publishing...",
        CLOSED: "Closing...",
        ARCHIVED: "Archiving...",
      };

      return labels[status];
    }

    return fallback;
  }

  const actionsDisabled =
    loading || Boolean(loadError) || Boolean(pendingAction);

  return (
    <main className="employer-dashboard manage-jobs-page">
      <header className="employer-header">
        <div>
          <Link to="/" className="brand">
            <span className="brand-icon">&lt;/&gt;</span>

            <span>
              dev<span className="brand-accent">hire</span>
            </span>
          </Link>

          <p>Employer workspace</p>
        </div>

        <Link to="/employer" className="btn btn-ghost">
          &larr; Dashboard
        </Link>
      </header>

      <section className="create-job-heading manage-jobs-heading">
        <div>
          <span className="section-kicker">
            EMPLOYER WORKSPACE
          </span>

          <h1>Manage your jobs.</h1>

          <p>
            Create, manage and track your developer
            opportunities from one workspace.
          </p>
        </div>

        <Link
          to="/employer/jobs/new"
          className="btn btn-primary"
        >
          + Post a job
        </Link>
      </section>

      <section
        className="manage-jobs-stats"
        aria-label="Vacancy statistics"
      >
        {statistics.map((item) => (
          <button
            key={item.status}
            type="button"
            className={
              `manage-stat-card manage-stat-${item.status.toLowerCase()}` +
              (filter === item.status ? " is-selected" : "")
            }
            onClick={() => setFilter(item.status)}
            aria-pressed={filter === item.status}
            disabled={loading || Boolean(loadError)}
          >
            <span className="manage-stat-icon">
              <JobIcon name={item.icon} />
            </span>

            <span className="manage-stat-value">
              {loading || loadError ? "--" : counts[item.status]}
            </span>

            <span className="manage-stat-label">
              {item.label}
            </span>

            <span className="manage-stat-description">
              {item.description}
            </span>
          </button>
        ))}
      </section>

      <section
        className="employer-content manage-jobs-content"
        aria-busy={loading}
      >
        <div className="employer-section-heading">
          <div>
            <h2>Your opportunities</h2>

            <p aria-live="polite">
              {loading
                ? "Loading your vacancies..."
                : loadError
                  ? "Unable to retrieve vacancies."
                  : `${visibleJobs.length} of ${jobs.length} vacancies`}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-ghost manage-refresh-button"
            onClick={refreshJobs}
            disabled={loading || Boolean(pendingAction)}
          >
            <JobIcon name="refresh" />
            Refresh
          </button>
        </div>

        <div
          className="manage-job-filters"
          role="group"
          aria-label="Filter vacancies by status"
        >
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              className={
                "manage-filter-button" +
                (filter === item.value ? " is-active" : "")
              }
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              disabled={loading || Boolean(loadError)}
            >
              {item.label}

              {!loading && !loadError && (
                <span>{counts[item.value]}</span>
              )}
            </button>
          ))}
        </div>

        <div className="manage-job-search">
          <JobIcon name="search" />

          <input
            type="search"
            aria-label="Search your vacancies"
            placeholder="Search by title, skill or location..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            disabled={loading || Boolean(loadError)}
          />

          {search && (
            <button
              type="button"
              className="manage-clear-search"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              Clear
            </button>
          )}
        </div>

        {notice && (
          <div
            className="manage-job-notice"
            role="status"
          >
            <JobIcon name="check" />
            <span>{notice}</span>
          </div>
        )}

        {actionError && (
          <p className="create-job-error" role="alert">
            {actionError}
          </p>
        )}

        {loading ? (
          <div className="employer-empty-state">
            <span className="empty-icon">
              <JobIcon name="briefcase" />
            </span>

            <h3>Loading your jobs...</h3>

            <p>
              Please wait while we retrieve your opportunities.
            </p>
          </div>
        ) : loadError ? (
          <div className="employer-empty-state">
            <h3>Unable to load your jobs</h3>

            <p role="alert">{loadError}</p>

            <button
              type="button"
              className="btn btn-primary"
              onClick={refreshJobs}
            >
              Try again
            </button>
          </div>
        ) : visibleJobs.length > 0 ? (
          <div className="managed-jobs-list">
            {visibleJobs.map((job) => {
              const status = getJobStatus(job, now);

              const deadlinePassed =
                Boolean(job.expiresAt) &&
                new Date(job.expiresAt).getTime() <= now;

              const createdDate = formatDate(job.createdAt);
              const deadline = formatDate(job.expiresAt);

              const canPublish =
                ["DRAFT", "CLOSED"].includes(status) &&
                !deadlinePassed;

              const canClose = [
                "PUBLISHED",
                "EXPIRED",
              ].includes(status);

              const canArchive = [
                "DRAFT",
                "PUBLISHED",
                "CLOSED",
                "EXPIRED",
              ].includes(status);

              return (
                <article
                  className="managed-job-card manage-job-card"
                  key={job.id}
                >
                  <div className="manage-job-card-top">
                    <div className="managed-job-info">
                      <div
                        className={
                          `company-logo ${job.color || "purple"}`
                        }
                      >
                        {job.initials}
                      </div>

                      <div className="manage-job-title">
                        <h3>{job.role}</h3>

                        <p>
                          {job.company} &middot; {job.location}
                          {job.geographicLocation
                            ? ` - ${job.geographicLocation}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <span
                      className={
                        `manage-status-badge status-${status.toLowerCase()}`
                      }
                    >
                      <span aria-hidden="true" />

                      {status === "EXPIRED"
                        ? "Expired"
                        : getJobStatusLabel(job)}
                    </span>
                  </div>

                  <div className="manage-job-metadata">
                    <span className="job-type">
                      {job.type}
                    </span>

                    {job.experienceLevel && (
                      <span className="manage-experience">
                        {job.experienceLevel
                          .charAt(0)
                          .toUpperCase() +
                          job.experienceLevel
                            .slice(1)
                            .toLowerCase()}
                      </span>
                    )}

                    <span>{job.salary}</span>
                  </div>

                  {job.tags.length > 0 && (
                    <div className="job-tags">
                      {job.tags.map((tag, index) => (
                        <span key={`${tag}-${index}`}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="manage-job-dates">
                    {createdDate && (
                      <span>Created {createdDate}</span>
                    )}

                    <span
                      className={
                        deadlinePassed
                          ? "manage-deadline-expired"
                          : ""
                      }
                    >
                      <JobIcon name="clock" />

                      {deadline
                        ? `Deadline: ${deadline}`
                        : "No application deadline"}
                    </span>
                  </div>

                  {deadlinePassed && (
                    <p className="manage-expiration-warning">
                      The application deadline has passed.
                      Edit the vacancy to update or remove it.
                    </p>
                  )}

                  <div className="manage-job-card-footer">
                    <div className="manage-job-primary-actions">
                      <Link
                        to={`/employer/jobs/${job.id}/edit`}
                        className="manage-action-link"
                      >
                        <JobIcon name="edit" />
                        Edit job
                      </Link>

                      {status === "PUBLISHED" && (
                        <Link
                          to={`/jobs/${job.id}`}
                          className="manage-action-link"
                        >
                          <JobIcon name="external" />
                          View job
                        </Link>
                      )}
                    </div>

                    <div className="manage-job-lifecycle-actions">
                      {canPublish && (
                        <button
                          type="button"
                          className="manage-lifecycle-button publish"
                          disabled={actionsDisabled}
                          onClick={() =>
                            handleStatusChange(
                              job,
                              "PUBLISHED",
                            )
                          }
                        >
                          {actionLabel(
                            job.id,
                            "PUBLISHED",
                            status === "DRAFT"
                              ? "Publish job"
                              : "Reopen job",
                          )}
                        </button>
                      )}

                      {canClose && (
                        <button
                          type="button"
                          className="manage-lifecycle-button close"
                          disabled={actionsDisabled}
                          onClick={() =>
                            handleStatusChange(job, "CLOSED")
                          }
                        >
                          {actionLabel(
                            job.id,
                            "CLOSED",
                            "Close job",
                          )}
                        </button>
                      )}

                      {canArchive && (
                        <button
                          type="button"
                          className="manage-lifecycle-button archive"
                          disabled={actionsDisabled}
                          onClick={() =>
                            handleStatusChange(
                              job,
                              "ARCHIVED",
                            )
                          }
                        >
                          <JobIcon name="archive" />

                          {actionLabel(
                            job.id,
                            "ARCHIVED",
                            "Archive",
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : jobs.length === 0 ? (
          <div className="employer-empty-state">
            <span className="empty-icon">
              <JobIcon name="briefcase" />
            </span>

            <h3>No vacancies yet</h3>

            <p>
              Create your first opportunity and start
              connecting with talented developers.
            </p>

            <Link
              to="/employer/jobs/new"
              className="btn btn-primary"
            >
              Create your first job
            </Link>
          </div>
        ) : (
          <div className="employer-empty-state">
            <span className="empty-icon">
              <JobIcon name="search" />
            </span>

            <h3>No matching vacancies</h3>

            <p>
              Try a different search or select another
              vacancy status.
            </p>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFilter("ALL");
                setSearch("");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
