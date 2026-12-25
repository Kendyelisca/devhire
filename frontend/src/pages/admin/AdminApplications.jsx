import { useEffect, useState } from "react";

import {
  getAdminApplications,
  getAdminApplicationDetails,
} from "../../utils/adminApi";

import "./AdminApplications.css";

const STATUSES = {
  SUBMITTED: "Submitted",
  REVIEWING: "Under review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

const INITIAL_FILTERS = {
  search: "",
  status: "",
  page: 1,
};

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not available";
}

function StatusBadge({ status }) {
  return (
    <span
      className={`dh-app-status ${status?.toLowerCase() || ""}`}
    >
      {STATUSES[status] || status}
    </span>
  );
}

function ApplicationDetails({ applicationId, onClose }) {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadDetails() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminApplicationDetails(
          applicationId,
          { signal: controller.signal },
        );

        if (active) setApplication(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load application.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();

    return () => {
      active = false;
      controller.abort();
    };
  }, [applicationId, reloadKey]);

  return (
    <section className="dh-app-panel">
      <div className="dh-app-toolbar">
        <h2>Application details</h2>

        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>

      {loading ? (
        <p role="status">Loading application...</p>
      ) : error ? (
        <div role="alert">
          <p className="dh-app-error">{error}</p>

          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : application && (
        <>
          <div className="dh-app-profile">
            <div className="dh-app-avatar">
              {application.user.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <h2>{application.user.name}</h2>
              <p>{application.job.title}</p>
              <small>
                {application.job.employer.companyName}
              </small>
            </div>

            <StatusBadge status={application.status} />
          </div>

          <dl className="dh-app-details-grid">
            <div>
              <dt>Application ID</dt>
              <dd>{application.id}</dd>
            </div>

            <div>
              <dt>Candidate ID</dt>
              <dd>{application.user.id}</dd>
            </div>

            <div>
              <dt>Candidate account</dt>
              <dd>
                {application.user.isActive
                  ? "Enabled"
                  : "Suspended"}
              </dd>
            </div>

            <div>
              <dt>Application status</dt>
              <dd>
                <StatusBadge status={application.status} />
              </dd>
            </div>

            <div>
              <dt>Vacancy ID</dt>
              <dd>{application.job.id}</dd>
            </div>

            <div>
              <dt>Vacancy status</dt>
              <dd>{application.job.status}</dd>
            </div>

            <div>
              <dt>Vacancy moderation</dt>
              <dd>{application.job.moderationStatus}</dd>
            </div>

            <div>
              <dt>Employer ID</dt>
              <dd>{application.job.employer.id}</dd>
            </div>

            <div>
              <dt>Application submitted</dt>
              <dd>{formatDate(application.appliedAt)}</dd>
            </div>

            <div>
              <dt>Last updated</dt>
              <dd>{formatDate(application.updatedAt)}</dd>
            </div>
          </dl>

          <div className="dh-app-readonly">
            This application is available for administrative
            monitoring only. Hiring decisions remain under
            employer control. Private CVs, cover letters and
            conversations are not exposed here.
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminApplications() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const timer = setTimeout(async () => {
      try {
        const data = await getAdminApplications({
          ...filters,
          limit: 20,
          signal: controller.signal,
        });

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load applications.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, refreshKey]);

  function prepareRequest() {
    setLoading(true);
    setError("");
    setResult(null);
    setSelectedId(null);
  }

  function updateFilter(name, value) {
    prepareRequest();

    setFilters((current) => ({
      ...current,
      [name]: value,
      page: 1,
    }));
  }

  function refresh() {
    prepareRequest();
    setRefreshKey((value) => value + 1);
  }

  function changePage(page) {
    if (page < 1 || page > 10000) return;

    prepareRequest();

    setFilters((current) => ({
      ...current,
      page,
    }));
  }

  const summary = result?.summary;
  const pagination = result?.pagination;

  const metrics = [
    ["Total applications", summary?.total],
    ["Under review", summary?.reviewing],
    ["Shortlisted", summary?.shortlisted],
    ["Interviews", summary?.interview],
    ["Hired", summary?.hired],
    [
      "Hiring rate",
      summary ? `${summary.hiringRate}%` : undefined,
    ],
  ];

  return (
    <div className="dh-admin-applications">
      <div className="dh-app-metrics">
        {metrics.map(([label, value]) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{value ?? "--"}</strong>
          </article>
        ))}
      </div>

      {summary && (
        <section className="dh-app-panel">
          <div className="dh-app-toolbar">
            <div>
              <h2>Recruitment pipeline</h2>
              <p>Current platform-wide application distribution.</p>
            </div>
          </div>

          <div className="dh-app-pipeline">
            {Object.entries(STATUSES).map(([status, label]) => {
              const count =
                summary[status.toLowerCase()] || 0;

              const percentage = summary.total
                ? (count / summary.total) * 100
                : 0;

              return (
                <div key={status} className="dh-app-pipeline-item">
                  <div>
                    <span>{label}</span>
                    <strong>{count}</strong>
                  </div>

                  <div className="dh-app-pipeline-track">
                    <div
                      className={status.toLowerCase()}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="dh-app-panel">
        <div className="dh-app-toolbar">
          <div>
            <h2>Recruitment activity</h2>
            <p>
              Monitor applications submitted across DevHire.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={refresh}
          >
            Refresh
          </button>
        </div>

        <div className="dh-app-filters">
          <label>
            Search
            <input
              type="search"
              maxLength={120}
              placeholder="Candidate, vacancy or company..."
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
            />
          </label>

          <label>
            Application status
            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter("status", event.target.value)
              }
            >
              <option value="">All statuses</option>

              {Object.entries(STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => {
              prepareRequest();
              setFilters({ ...INITIAL_FILTERS });
            }}
          >
            Reset filters
          </button>
        </div>

        {loading ? (
          <p className="dh-app-empty" role="status">
            Loading applications...
          </p>
        ) : error ? (
          <div className="dh-app-empty" role="alert">
            <p className="dh-app-error">{error}</p>

            <button type="button" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : !result?.applications.length ? (
          <div className="dh-app-empty">
            <h3>No matching applications</h3>
            <p>
              Applications submitted by developers will appear here.
            </p>
          </div>
        ) : (
          <div className="dh-app-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Vacancy</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Applied</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {result.applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <div className="dh-app-candidate">
                        <div className="dh-app-avatar">
                          {application.user.name
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>{application.user.name}</strong>

                          {!application.user.isActive && (
                            <small>Suspended account</small>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>{application.job.title}</td>

                    <td>
                      {application.job.employer.companyName}
                    </td>

                    <td>
                      <StatusBadge status={application.status} />
                    </td>

                    <td>{formatDate(application.appliedAt)}</td>

                    <td>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedId(application.id)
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

        {!loading && pagination && (
          <div className="dh-app-pagination">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => changePage(filters.page - 1)}
            >
              Previous
            </button>

            <span>
              Page {filters.page} of{" "}
              {Math.max(1, pagination.totalPages)}
              {" - "}{pagination.total} applications
            </span>

            <button
              type="button"
              disabled={
                !pagination.hasNextPage || filters.page >= 10000
              }
              onClick={() => changePage(filters.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>

      {selectedId && (
        <ApplicationDetails
          key={selectedId}
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
