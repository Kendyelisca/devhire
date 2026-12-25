import { useEffect, useState } from "react";

import {
  getAdminEmployers,
  getAdminEmployerDetails,
} from "../../utils/adminApi";

import AdminAccountControls from "./AdminAccountControls";

import "./AdminEmployers.css";

const INITIAL_FILTERS = {
  search: "",
  status: "",
  verification: "",
  page: 1,
};

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`dh-employer-status ${
        active ? "is-active" : "is-suspended"
      }`}
    >
      <span />
      {active ? "Enabled" : "Suspended"}
    </span>
  );
}

function CompanyAvatar({ name }) {
  return (
    <div className="dh-employer-avatar">
      {name?.charAt(0).toUpperCase() || "C"}
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="dh-employer-metric">
      <span>{label}</span>
      <strong>{value ?? "-"}</strong>
    </div>
  );
}

function Distribution({ title, counts, statuses }) {
  return (
    <div className="dh-employer-distribution">
      <h3>{title}</h3>

      {statuses.map((status) => {
        const count = counts[status] ?? 0;

        const percentage = counts.total
          ? count / counts.total * 100
          : 0;

        return (
          <div
            className="dh-employer-distribution-row"
            key={status}
          >
            <span>{status}</span>

            <div className="dh-employer-track">
              <div
                className={`dh-employer-fill is-${status}`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <strong>{count}</strong>
          </div>
        );
      })}
    </div>
  );
}

function EmployerDetails({
  employerId,
  onClose,
  onUpdated,
}) {
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError("");

    getAdminEmployerDetails(employerId, {
      signal: controller.signal,
    })
      .then((result) => {
        if (active) setEmployer(result);
      })
      .catch((err) => {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load company.",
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
  }, [employerId, retryKey]);

  return (
    <section
      className="dh-employer-panel"
      aria-labelledby="dh-employer-details-title"
    >
      <div className="dh-employer-toolbar">
        <div>
          <span className="dh-employer-kicker">
            COMPANY INFORMATION
          </span>

          <h2 id="dh-employer-details-title">
            Employer details
          </h2>
        </div>

        <button
          type="button"
          className="dh-employer-button"
          onClick={onClose}
        >
          Close details
        </button>
      </div>

      {loading ? (
        <p role="status">Loading company details...</p>
      ) : error ? (
        <div role="alert">
          <p>{error}</p>

          <button
            className="dh-employer-button"
            onClick={() => setRetryKey((v) => v + 1)}
          >
            Try again
          </button>
        </div>
      ) : employer ? (
        <>
          <div className="dh-employer-profile">
            <CompanyAvatar
              name={employer.companyName}
            />

            <div>
              <h2>{employer.companyName}</h2>

              <p>
                {employer.location ||
                  "Location not provided"}
              </p>

              <StatusBadge
                active={employer.user.isActive}
              />
            </div>
          </div>

          <dl className="dh-employer-details-grid">
            <div>
              <dt>Company owner</dt>
              <dd>{employer.user.name}</dd>
            </div>

            <div>
              <dt>Email address</dt>
              <dd>{employer.user.email}</dd>
            </div>

            <div>
              <dt>Email verification</dt>
              <dd>
                {employer.user.emailVerifiedAt
                  ? "Verified"
                  : "Unverified"}
              </dd>
            </div>

            <div>
              <dt>Registered</dt>
              <dd>{formatDate(employer.createdAt)}</dd>
            </div>

            <div>
              <dt>Company website</dt>
              <dd>
                {employer.website || "Not provided"}
              </dd>
            </div>

            <div>
              <dt>Employer ID</dt>
              <dd>{employer.id}</dd>
            </div>
          </dl>

          <div className="dh-employer-description">
            <h3>About the company</h3>

            <p>
              {employer.description ||
                "No company description provided."}
            </p>
          </div>

          <div className="dh-employer-section">
            <h3>Recruitment performance</h3>

            <div className="dh-employer-metrics">
              <MetricCard
                label="Total jobs"
                value={employer.statistics.jobs.total}
              />

              <MetricCard
                label="Applications"
                value={
                  employer.statistics.applications.total
                }
              />

              <MetricCard
                label="Hired candidates"
                value={
                  employer.statistics.applications.hired
                }
              />

              <MetricCard
                label="Hiring rate"
                value={
                  `${employer.statistics.applications.hiringRate}%`
                }
              />
            </div>
          </div>

          <div className="dh-employer-breakdowns">
            <Distribution
              title="Job distribution"
              counts={employer.statistics.jobs}
              statuses={[
                "published",
                "draft",
                "closed",
                "archived",
              ]}
            />

            <Distribution
              title="Application distribution"
              counts={employer.statistics.applications}
              statuses={[
                "submitted",
                "reviewing",
                "shortlisted",
                "interview",
                "hired",
                "rejected",
                "withdrawn",
              ]}
            />
          </div>

          <div className="dh-employer-section">
            <h3>Recent job postings</h3>

            {employer.recentJobs.length === 0 ? (
              <p>No jobs have been created.</p>
            ) : (
              <div className="dh-employer-recent-jobs">
                {employer.recentJobs.map((job) => (
                  <div
                    className="dh-employer-job"
                    key={job.id}
                  >
                    <div>
                      <strong>{job.title}</strong>

                      <small>
                        {formatDate(job.createdAt)}
                        {" - "}
                        {job._count.applications}
                        {" applications"}
                      </small>
                    </div>

                    <span
                      className={`dh-employer-job-status is-${job.status.toLowerCase()}`}
                    >
                      {job.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <AdminAccountControls
            key={employer.user.id}
            user={employer.user}
            onUpdated={(updatedUser) => {
              setEmployer((current) => ({
                ...current,
                user: {
                  ...current.user,
                  ...updatedUser,
                },
              }));

              onUpdated();
            }}
          />
        </>
      ) : null}
    </section>
  );
}

export default function AdminEmployers() {
  const [filters, setFilters] =
    useState(INITIAL_FILTERS);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedId, setSelectedId] =
    useState(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const timer = setTimeout(async () => {
      try {
        const data = await getAdminEmployers({
          ...filters,
          limit: 20,
          signal: controller.signal,
        });

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message ||
              "Unable to load registered employers.",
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
  }

  function updateFilter(name, value) {
    prepareRequest();
    setSelectedId(null);

    setFilters((current) => ({
      ...current,
      [name]: value,
      page: 1,
    }));
  }

  function changePage(page) {
    if (loading || page < 1 || page > 10000) {
      return;
    }

    prepareRequest();
    setSelectedId(null);

    setFilters((current) => ({
      ...current,
      page,
    }));
  }

  function refresh({ preserveDetails = false } = {}) {
    prepareRequest();

    if (!preserveDetails) {
      setSelectedId(null);
    }

    setFilters((current) => ({
      ...current,
      page: 1,
    }));

    setRefreshKey((value) => value + 1);
  }

  const employers = result?.employers ?? [];
  const summary = result?.summary;
  const pagination = result?.pagination;

  return (
    <div className="dh-admin-employers">
      <div className="dh-employer-toolbar">
        <div>
          <h2>Registered companies</h2>

          <p>
            Monitor employers and recruitment activity.
          </p>
        </div>

        <button
          type="button"
          className="dh-employer-button"
          onClick={() => refresh()}
          disabled={loading}
        >
          Refresh data
        </button>
      </div>

      <div className="dh-employer-metrics">
        <MetricCard
          label="Registered employers"
          value={summary?.registered}
        />

        <MetricCard
          label="Enabled employers"
          value={summary?.active}
        />

        <MetricCard
          label="Suspended employers"
          value={summary?.suspended}
        />
      </div>

      <section className="dh-employer-panel">
        <div className="dh-employer-filters">
          <label className="dh-employer-search">
            Search companies

            <input
              type="search"
              placeholder="Company, owner or email..."
              value={filters.search}
              maxLength={120}
              onChange={(event) =>
                updateFilter(
                  "search",
                  event.target.value,
                )
              }
            />
          </label>

          <label>
            Account status

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter(
                  "status",
                  event.target.value,
                )
              }
            >
              <option value="">All statuses</option>
              <option value="active">Enabled</option>
              <option value="suspended">
                Suspended
              </option>
            </select>
          </label>

          <label>
            Email verification

            <select
              value={filters.verification}
              onChange={(event) =>
                updateFilter(
                  "verification",
                  event.target.value,
                )
              }
            >
              <option value="">All accounts</option>
              <option value="verified">Verified</option>
              <option value="unverified">
                Unverified
              </option>
            </select>
          </label>

          <button
            type="button"
            className="dh-employer-button"
            onClick={() => {
              prepareRequest();
              setSelectedId(null);
              setFilters({ ...INITIAL_FILTERS });
            }}
          >
            Reset
          </button>
        </div>

        {loading ? (
          <div
            className="dh-employer-empty"
            role="status"
          >
            Loading registered employers...
          </div>
        ) : error ? (
          <div
            className="dh-employer-empty"
            role="alert"
          >
            <p>{error}</p>

            <button
              className="dh-employer-button"
              onClick={() => refresh()}
            >
              Try again
            </button>
          </div>
        ) : employers.length === 0 ? (
          <div className="dh-employer-empty">
            No employers match your search.
          </div>
        ) : (
          <div className="dh-employer-table-wrap">
            <table className="dh-employer-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Account status</th>
                  <th>Email</th>
                  <th>Jobs</th>
                  <th>Applications</th>
                  <th>Hired</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {employers.map((employer) => (
                  <tr key={employer.id}>
                    <td>
                      <div className="dh-employer-company">
                        <CompanyAvatar
                          name={employer.companyName}
                        />

                        <div>
                          <strong>
                            {employer.companyName}
                          </strong>

                          <small>
                            {employer.user.email}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <StatusBadge
                        active={employer.user.isActive}
                      />
                    </td>

                    <td>
                      <span
                        className={
                          employer.user.emailVerifiedAt
                            ? "dh-employer-verified"
                            : "dh-employer-unverified"
                        }
                      >
                        {employer.user.emailVerifiedAt
                          ? "Verified"
                          : "Unverified"}
                      </span>
                    </td>

                    <td>{employer.recruitment.jobs}</td>

                    <td>
                      {employer.recruitment.applications}
                    </td>

                    <td>{employer.recruitment.hired}</td>

                    <td>
                      {formatDate(employer.createdAt)}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="dh-employer-button"
                        aria-expanded={
                          selectedId === employer.id
                        }
                        onClick={() =>
                          setSelectedId(employer.id)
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

        {pagination && (
          <div className="dh-employer-pagination">
            <span>
              {pagination.total} matching companies
              {" - "}
              Page {pagination.page} of{" "}
              {Math.max(1, pagination.totalPages)}
            </span>

            <div>
              <button
                className="dh-employer-button"
                disabled={
                  loading ||
                  !pagination.hasPreviousPage
                }
                onClick={() =>
                  changePage(pagination.page - 1)
                }
              >
                Previous
              </button>

              <button
                className="dh-employer-button"
                disabled={
                  loading ||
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
        )}
      </section>

      {selectedId && (
        <EmployerDetails
          key={selectedId}
          employerId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={() =>
            refresh({ preserveDetails: true })
          }
        />
      )}
    </div>
  );
}
