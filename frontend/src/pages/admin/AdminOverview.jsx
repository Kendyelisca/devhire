import AdminRecentActivity from "./AdminRecentActivity";
import { useEffect, useState } from "react";
import { getAdminStatistics } from "../../utils/adminApi";
import "./AdminOverview.css";

const numberFormatter = new Intl.NumberFormat("en-US");

function formatNumber(value) {
  return numberFormatter.format(value);
}

function MetricIcon({ type }) {
  const paths = {
    users: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 20v-3a6 6 0 0 1 12 0v3" />
        <path d="M16 4a3 3 0 0 1 0 6M18 13a5 5 0 0 1 3 5v2" />
      </>
    ),
    code: (
      <>
        <path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-5h4v5" />
      </>
    ),
    jobs: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V3h8v4M3 12h18M10 12v3h4v-3" />
      </>
    ),
    applications: (
      <>
        <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6" />
      </>
    ),
    hired: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2M16 12l2 2 4-5" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  );
}

function MetricCard({ label, value, detail, icon, color }) {
  return (
    <article className="dh-metric-card">
      <div className="dh-metric-top">
        <span>{label}</span>

        <div className={`dh-metric-icon is-${color}`}>
          <MetricIcon type={icon} />
        </div>
      </div>

      <strong>{formatNumber(value)}</strong>

      <small>{detail}</small>
    </article>
  );
}

function RegistrationChart({ registrations }) {
  const maximum = Math.max(
    1,
    ...registrations.map((day) => day.count),
  );

  return (
    <section className="dh-analytics-panel">
      <div className="dh-analytics-heading">
        <div>
          <h2>Platform growth</h2>
          <p>New registrations over 7 calendar days (UTC).</p>
        </div>

        <span className="dh-chart-total">
          {formatNumber(
            registrations.reduce(
              (sum, day) => sum + day.count,
              0,
            ),
          )}
          {" "}new
        </span>
      </div>

      <div className="dh-growth-chart">
        {registrations.map((day) => {
          const date = new Date(`${day.date}T00:00:00Z`);

          const label = date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          });

          return (
            <div
              className="dh-chart-column"
              key={day.date}
            >
              <div className="dh-chart-track">
                <div
                  className="dh-chart-bar"
                  style={{
                    height: `${(day.count / maximum) * 85}%`,
                  }}
                >
                  <span>{formatNumber(day.count)}</span>
                </div>
              </div>

              <small>{label}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Breakdown({ title, description, items, total }) {
  return (
    <section className="dh-analytics-panel">
      <div className="dh-analytics-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>

      <div className="dh-breakdown">
        {items.map(({ label, count, color }) => (
          <div className="dh-breakdown-item" key={label}>
            <div className="dh-breakdown-label">
              <span>
                <i style={{ backgroundColor: color }} />
                {label}
              </span>

              <strong>{formatNumber(count)}</strong>
            </div>

            <div className="dh-breakdown-track">
              <div
                style={{
                  width: `${total ? (count / total) * 100 : 0}%`,
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AdminOverview() {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadStatistics() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminStatistics({
          signal: controller.signal,
        });

        if (active) {
          setStatistics(data);
        }
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load statistics.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStatistics();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);

  const refresh = () => {
    setRefreshKey((value) => value + 1);
  };

  const users = statistics?.users;
  const jobs = statistics?.jobs;
  const applications = statistics?.applications;

  return (
    <section className="dh-admin-overview">
      <div className="dh-overview-toolbar">
        <div>
          <h2>Platform statistics</h2>
          <p>
            {statistics
              ? `Last updated: ${new Date(
                  statistics.generatedAt,
                ).toLocaleString()}`
              : "Database-powered platform analytics."}
          </p>
        </div>

        <button
          type="button"
          className="dh-overview-refresh"
          onClick={refresh}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      {error && (
        <div className="dh-overview-error" role="alert">
          {error}
          {statistics && " Showing last successful snapshot."}
        </div>
      )}

      {!statistics && loading && (
        <div className="dh-metrics-grid" role="status">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              className="dh-metric-card dh-metric-skeleton"
              key={index}
            >
              Loading...
            </div>
          ))}
        </div>
      )}

      {statistics && (
        <>
          <div className="dh-metrics-grid">
            <MetricCard
              label="Total users"
              value={users.total}
              detail={`${formatNumber(users.recentRegistrations)} new in 7 days`}
              icon="users"
              color="purple"
            />

            <MetricCard
              label="Developers"
              value={users.developers}
              detail="Registered developer accounts"
              icon="code"
              color="blue"
            />

            <MetricCard
              label="Employers"
              value={users.employers}
              detail="Registered employer accounts"
              icon="building"
              color="cyan"
            />

            <MetricCard
              label="Published jobs"
              value={jobs.published}
              detail={`${formatNumber(jobs.total)} total job listings`}
              icon="jobs"
              color="amber"
            />

            <MetricCard
              label="Applications"
              value={applications.total}
              detail="Across all application statuses"
              icon="applications"
              color="purple"
            />

            <MetricCard
              label="Successful hires"
              value={applications.hired}
              detail={`${applications.hiringRate}% of all applications`}
              icon="hired"
              color="green"
            />
          </div>

          <div className="dh-analytics-grid">
            <RegistrationChart
              registrations={statistics.growth.registrations}
            />

            <Breakdown
              title="Account status"
              description="Account availability and verification."
              total={users.total}
              items={[
                {
                  label: "Enabled accounts",
                  count: users.active,
                  color: "#4ade80",
                },
                {
                  label: "Suspended accounts",
                  count: users.suspended,
                  color: "#f87171",
                },
                {
                  label: "Verified emails",
                  count: users.verified,
                  color: "#818cf8",
                },
                {
                  label: "Unverified emails",
                  count: users.unverified,
                  color: "#fbbf24",
                },
              ]}
            />

            <Breakdown
              title="Job listings"
              description="Current job status distribution."
              total={jobs.total}
              items={[
                { label: "Published", count: jobs.published, color: "#4ade80" },
                { label: "Draft", count: jobs.draft, color: "#fbbf24" },
                { label: "Closed", count: jobs.closed, color: "#60a5fa" },
                { label: "Archived", count: jobs.archived, color: "#94a3b8" },
              ]}
            />

            <Breakdown
              title="Recruitment pipeline"
              description="Current application status distribution."
              total={applications.total}
              items={[
                { label: "Submitted", count: applications.submitted, color: "#818cf8" },
                { label: "Reviewing", count: applications.reviewing, color: "#60a5fa" },
                { label: "Shortlisted", count: applications.shortlisted, color: "#c084fc" },
                { label: "Interview", count: applications.interview, color: "#fbbf24" },
                { label: "Hired", count: applications.hired, color: "#4ade80" },
                { label: "Rejected", count: applications.rejected, color: "#f87171" },
                { label: "Withdrawn", count: applications.withdrawn, color: "#94a3b8" },
              ]}
            />
          </div>
        </>
      )}

      <AdminRecentActivity refreshKey={refreshKey} />
    </section>
  );
}
