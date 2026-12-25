import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getEmployerJobs,
  getJobStatus,
} from "../../utils/jobApi";
import {
  getEmployerApplications,
  APPLICATION_STATUS_LABELS,
} from "../../utils/applicationApi";
import { useAuth } from "../../context/AuthContext";
import "../../App.css";
import "./EmployerDashboard.css";

const PIPELINE = [
  { status: "SUBMITTED", color: "#aaa8ff" },
  { status: "REVIEWING", color: "#60a5fa" },
  { status: "SHORTLISTED", color: "#c084fc" },
  { status: "INTERVIEW", color: "#fbbf24" },
  { status: "HIRED", color: "#4ade80" },
  { status: "REJECTED", color: "#fb7185" },
  { status: "WITHDRAWN", color: "#9299ad" },
];

const JOB_STATUSES = [
  { status: "PUBLISHED", label: "Published" },
  { status: "DRAFT", label: "Drafts" },
  { status: "CLOSED", label: "Closed" },
  { status: "EXPIRED", label: "Expired" },
];

function DashboardIcon({ name, size = 22 }) {
  const paths = {
    jobs: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M3 13h18M10 13v2h4v-2" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 21v-2a6 6 0 0 0-4-5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-2a6 6 0 0 1 12 0v2M16 12l2 2 4-4" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18M7 16v-4M12 16V8M17 16V5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    file: (
      <>
        <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.jobs}
    </svg>
  );
}

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unavailable";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatStatus(status) {
  if (!status) return "Unknown";

  return (
    APPLICATION_STATUS_LABELS[status] ||
    status.charAt(0) + status.slice(1).toLowerCase()
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`ed-status ed-status-${(
        status || "unknown"
      ).toLowerCase()}`}
    >
      <span className="ed-status-dot" />
      {formatStatus(status)}
    </span>
  );
}

function StatCard({ label, value, icon, color, description, to }) {
  return (
    <Link
      to={to}
      className="ed-stat-card"
      style={{ "--stat-color": color }}
    >
      <div className="ed-stat-top">
        <span className="ed-stat-icon">
          <DashboardIcon name={icon} />
        </span>
        <DashboardIcon name="arrow" size={17} />
      </div>

      <span className="ed-stat-label">{label}</span>
      <strong className="ed-stat-value">{value}</strong>
      <span className="ed-stat-description">{description}</span>
    </Link>
  );
}

function PanelState({ loading, error, empty, onRetry, children }) {
  if (loading) {
    return (
      <div className="ed-panel-state" role="status">
        Loading your information...
      </div>
    );
  }

  if (error) {
    return (
      <div className="ed-panel-state" role="alert">
        <p>{error}</p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onRetry}
        >
          Try again
        </button>
      </div>
    );
  }

  return empty ? (
    <div className="ed-panel-state">{empty}</div>
  ) : (
    children
  );
}

export default function EmployerDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [jobsLoading, setJobsLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] =
    useState(true);

  const [jobsError, setJobsError] = useState("");
  const [applicationsError, setApplicationsError] =
    useState("");

  const [refreshKey, setRefreshKey] = useState(0);
  const [now, setNow] = useState(Date.now());

  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let active = true;

    setJobs([]);
    setApplications([]);
    setJobsLoading(true);
    setApplicationsLoading(true);
    setJobsError("");
    setApplicationsError("");
    setLastUpdated(null);

    async function loadDashboard() {
      const jobsRequest = getEmployerJobs()
        .then((data) => {
          if (active) setJobs(data);
          return true;
        })
        .catch((error) => {
          if (active) {
            setJobsError(
              error.message || "Unable to load your vacancies."
            );
          }
          return false;
        })
        .finally(() => {
          if (active) setJobsLoading(false);
        });

      const applicationsRequest = getEmployerApplications()
        .then((data) => {
          if (active) setApplications(data);
          return true;
        })
        .catch((error) => {
          if (active) {
            setApplicationsError(
              error.message || "Unable to load applications."
            );
          }
          return false;
        })
        .finally(() => {
          if (active) setApplicationsLoading(false);
        });

      const results = await Promise.all([
        jobsRequest,
        applicationsRequest,
      ]);

      if (active) {
        setNow(Date.now());

        if (results.every(Boolean)) {
          setLastUpdated(new Date());
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey]);

  useEffect(() => {
    const updateClock = () => setNow(Date.now());

    const timer = window.setInterval(updateClock, 15000);

    window.addEventListener("focus", updateClock);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", updateClock);
    };
  }, []);

  const refresh = () => {
    setRefreshKey((current) => current + 1);
  };

  const loading = jobsLoading || applicationsLoading;

  const jobCounts = {
    PUBLISHED: 0,
    DRAFT: 0,
    CLOSED: 0,
    EXPIRED: 0,
  };

  for (const job of jobs) {
    const status = getJobStatus(job, now);

    if (Object.hasOwn(jobCounts, status)) {
      jobCounts[status]++;
    }
  }

  const applicationCounts = Object.fromEntries(
    PIPELINE.map(({ status }) => [status, 0])
  );

  for (const application of applications) {
    if (Object.hasOwn(applicationCounts, application.status)) {
      applicationCounts[application.status]++;
    }
  }

  const totalApplications = applications.length;

  const openRecruitment =
    applicationCounts.SUBMITTED +
    applicationCounts.REVIEWING +
    applicationCounts.SHORTLISTED +
    applicationCounts.INTERVIEW;

  const conversionRate = totalApplications
    ? (applicationCounts.HIRED / totalApplications) * 100
    : 0;

  const jobValue = (value) =>
    jobsLoading ? "..." : jobsError ? "-" : value;

  const applicationValue = (value) =>
    applicationsLoading
      ? "..."
      : applicationsError
        ? "-"
        : value;

  const recentJobs = [...jobs]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
    )
    .slice(0, 5);

  const recentApplications = [...applications]
    .sort(
      (a, b) =>
        new Date(b.appliedAt || 0).getTime() -
        new Date(a.appliedAt || 0).getTime()
    )
    .slice(0, 5);

  return (
    <main className="employer-dashboard ed-dashboard">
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

        <div className="ed-header-actions">
          <Link
            to="/employer/profile"
            className="btn btn-ghost"
          >
            Company profile
          </Link>

          <Link to="/jobs" className="btn btn-ghost">
            View job board &rarr;
          </Link>
        </div>
      </header>

      <section className="ed-welcome">
        <div>
          <span className="section-kicker">
            RECRUITMENT OVERVIEW
          </span>

          <h1>Welcome back, {user?.name || "Employer"}.</h1>

          <p>
            Track your opportunities, discover talented developers
            and manage your recruitment pipeline.
          </p>
        </div>

        <Link
          to="/employer/jobs/new"
          className="btn btn-primary ed-action-button"
        >
          <DashboardIcon name="plus" size={18} />
          Post a job
        </Link>
      </section>

      <div className="ed-toolbar">
        <span>
          {lastUpdated
            ? `Updated at ${lastUpdated.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : loading
              ? "Loading recruitment data..."
              : "Some information could not be refreshed."}
        </span>

        <button
          type="button"
          className="btn btn-ghost ed-action-button"
          disabled={loading}
          onClick={refresh}
        >
          <DashboardIcon name="refresh" size={17} />
          {loading ? "Refreshing..." : "Refresh dashboard"}
        </button>
      </div>

      <section
        className="ed-stats"
        aria-label="Recruitment statistics"
      >
        <StatCard
          label="Active vacancies"
          value={jobValue(jobCounts.PUBLISHED)}
          icon="jobs"
          color="#4ade80"
          description="Published and accepting applications"
          to="/employer/jobs"
        />

        <StatCard
          label="Total applications"
          value={applicationValue(totalApplications)}
          icon="users"
          color="#aaa8ff"
          description="All received applications"
          to="/employer/applications"
        />

        <StatCard
          label="Awaiting review"
          value={applicationValue(applicationCounts.SUBMITTED)}
          icon="clock"
          color="#fbbf24"
          description="Newly submitted applications"
          to="/employer/applications"
        />

        <StatCard
          label="Candidates hired"
          value={applicationValue(applicationCounts.HIRED)}
          icon="check"
          color="#60a5fa"
          description="Applications marked as hired"
          to="/employer/applications"
        />
      </section>

      <section className="ed-analytics">
        <article className="ed-panel">
          <div className="ed-panel-heading">
            <div>
              <span className="ed-eyebrow">TALENT ACQUISITION</span>
              <h2>Recruitment pipeline</h2>
              <p>Current distribution of application statuses.</p>
            </div>

            <DashboardIcon name="chart" />
          </div>

          <PanelState
            loading={applicationsLoading}
            error={applicationsError}
            onRetry={refresh}
          >
            <div className="ed-pipeline">
              {PIPELINE.map(({ status, color }) => {
                const count = applicationCounts[status];

                const percentage = totalApplications
                  ? (count / totalApplications) * 100
                  : 0;

                return (
                  <div className="ed-pipeline-row" key={status}>
                    <div className="ed-pipeline-label">
                      <span>{formatStatus(status)}</span>
                      <strong>{count}</strong>
                    </div>

                    <div
                      className="ed-progress-track"
                      role="progressbar"
                      aria-label={formatStatus(status)}
                      aria-valuenow={count}
                      aria-valuemin={0}
                      aria-valuemax={totalApplications || 1}
                    >
                      <div
                        className="ed-progress-fill"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </PanelState>
        </article>

        <div className="ed-analytics-side">
          <article className="ed-panel">
            <div className="ed-panel-heading">
              <div>
                <span className="ed-eyebrow">OPPORTUNITIES</span>
                <h2>Vacancy overview</h2>
                <p>Your current job inventory.</p>
              </div>
              <DashboardIcon name="jobs" />
            </div>

            <PanelState
              loading={jobsLoading}
              error={jobsError}
              onRetry={refresh}
            >
              <div className="ed-vacancy-summary">
                {JOB_STATUSES.map(({ status, label }) => (
                  <div className="ed-summary-row" key={status}>
                    <span className="ed-summary-label">
                      <span
                        className={`ed-summary-dot ed-dot-${status.toLowerCase()}`}
                      />
                      {label}
                    </span>

                    <strong>{jobCounts[status]}</strong>
                  </div>
                ))}
              </div>
            </PanelState>

            <Link to="/employer/jobs" className="ed-panel-link">
              Manage vacancies
              <DashboardIcon name="arrow" size={17} />
            </Link>
          </article>

          <article className="ed-panel">
            <span className="ed-eyebrow">PERFORMANCE</span>

            <div className="ed-performance">
              <div>
                <p>Hiring conversion</p>
                <strong>
                  {applicationValue(
                    totalApplications
                      ? `${conversionRate.toFixed(1)}%`
                      : "N/A"
                  )}
                </strong>
              </div>

              <div>
                <p>Open recruitment</p>
                <strong>
                  {applicationValue(openRecruitment)}
                </strong>
              </div>
            </div>

            <p className="ed-performance-note">
              Hired applications as a share of all received
              applications.
            </p>
          </article>
        </div>
      </section>

      <section className="ed-quick-actions">
        <Link to="/employer/jobs/new" className="ed-quick-card">
          <span className="ed-quick-icon">
            <DashboardIcon name="plus" />
          </span>
          <div>
            <strong>Create a vacancy</strong>
            <p>Find your next developer.</p>
          </div>
          <DashboardIcon name="arrow" size={18} />
        </Link>

        <Link to="/employer/jobs" className="ed-quick-card">
          <span className="ed-quick-icon">
            <DashboardIcon name="jobs" />
          </span>
          <div>
            <strong>Manage vacancies</strong>
            <p>Update your opportunities.</p>
          </div>
          <DashboardIcon name="arrow" size={18} />
        </Link>

        <Link
          to="/employer/applications"
          className="ed-quick-card"
        >
          <span className="ed-quick-icon">
            <DashboardIcon name="users" />
          </span>
          <div>
            <strong>Review candidates</strong>
            <p>Manage your recruitment.</p>
          </div>
          <DashboardIcon name="arrow" size={18} />
        </Link>
      </section>

      <section className="ed-panel">
        <div className="ed-panel-heading">
          <div>
            <h2>Recent vacancies</h2>
            <p>Your five most recently created opportunities.</p>
          </div>

          <Link to="/employer/jobs" className="ed-panel-link">
            View all
            <DashboardIcon name="arrow" size={17} />
          </Link>
        </div>

        <PanelState
          loading={jobsLoading}
          error={jobsError}
          onRetry={refresh}
          empty={
            recentJobs.length === 0
              ? "No vacancies yet. Create your first opportunity."
              : null
          }
        >
          <div className="ed-list">
            {recentJobs.map((job) => (
              <article className="ed-list-item" key={job.id}>
                <span className="ed-list-icon">
                  <DashboardIcon name="jobs" />
                </span>

                <div className="ed-list-info">
                  <h3>{job.role || job.title}</h3>
                  <p>
                    {job.location} &middot; {job.type}
                    {job.geographicLocation
                      ? ` - ${job.geographicLocation}`
                      : ""}
                  </p>
                  <small>Created {formatDate(job.createdAt)}</small>
                </div>

                <StatusBadge status={getJobStatus(job, now)} />

                <Link
                  to={`/employer/jobs/${job.id}/edit`}
                  className="ed-list-action"
                >
                  Edit
                  <DashboardIcon name="arrow" size={15} />
                </Link>
              </article>
            ))}
          </div>
        </PanelState>
      </section>

      <section className="ed-panel">
        <div className="ed-panel-heading">
          <div>
            <h2>Recent applications</h2>
            <p>Keep up with your latest candidates.</p>
          </div>

          <Link
            to="/employer/applications"
            className="ed-panel-link"
          >
            View all
            <DashboardIcon name="arrow" size={17} />
          </Link>
        </div>

        <PanelState
          loading={applicationsLoading}
          error={applicationsError}
          onRetry={refresh}
          empty={
            recentApplications.length === 0
              ? "No applications received yet."
              : null
          }
        >
          <div className="ed-list">
            {recentApplications.map((application) => (
              <article
                className="ed-list-item"
                key={application.id}
              >
                <span className="ed-candidate-avatar">
                  {(application.fullName || "C")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part.charAt(0))
                    .join("")
                    .toUpperCase()}
                </span>

                <div className="ed-list-info">
                  <h3>{application.fullName}</h3>
                  <p>{application.jobRole}</p>
                  <small>
                    Applied {formatDate(application.appliedAt)}
                  </small>
                </div>

                <StatusBadge status={application.status} />

                <Link
                  to="/employer/applications"
                  className="ed-list-action"
                >
                  Review
                  <DashboardIcon name="arrow" size={15} />
                </Link>
              </article>
            ))}
          </div>
        </PanelState>
      </section>
    </main>
  );
}
