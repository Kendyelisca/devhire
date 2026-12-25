import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminAuditLogs } from "../../utils/adminApi";

import "./AdminRecentActivity.css";

const ACTIONS = {
  USER_SUSPENDED: {
    label: "Account suspended",
    icon: "!",
    color: "red",
  },
  USER_REACTIVATED: {
    label: "Account reactivated",
    icon: "+",
    color: "green",
  },
  JOB_BLOCKED: {
    label: "Vacancy blocked",
    icon: "!",
    color: "red",
  },
  JOB_RESTORED: {
    label: "Vacancy restored",
    icon: "+",
    color: "green",
  },
  REPORT_INVESTIGATING: {
    label: "Investigation started",
    icon: "?",
    color: "amber",
  },
  REPORT_RESOLVED: {
    label: "Report resolved",
    icon: "+",
    color: "green",
  },
  REPORT_DISMISSED: {
    label: "Report dismissed",
    icon: "-",
    color: "neutral",
  },
};

const TARGETS = {
  USER: "User account",
  JOB: "Vacancy",
  JOB_REPORT: "Community report",
};

function formatDate(value) {
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminRecentActivity({
  refreshKey = 0,
}) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadActivity() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminAuditLogs({
          page: 1,
          limit: 5,
          signal: controller.signal,
        });

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message ||
              "Unable to load administrative activity.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadActivity();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey, retryKey]);

  const summary = result?.summary;

  const metrics = [
    ["Recorded actions", summary?.total],
    ["Last 24 hours", summary?.recent24Hours],
    ["Last 7 days", summary?.recent7Days],
  ];

  return (
    <section className="dh-recent-activity">
      <div className="dh-activity-heading">
        <div>
          <span className="dh-activity-kicker">
            TRUST AND SAFETY
          </span>

          <h2>Administrative activity</h2>

          <p>
            Monitor recent moderation decisions and
            administrative accountability.
          </p>
        </div>

        <Link
          className="dh-activity-link"
          to="/admin?section=audit-logs"
        >
          View audit logs
        </Link>
      </div>

      <div className="dh-activity-metrics">
        {metrics.map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>
              {value === undefined
                ? "--"
                : value.toLocaleString("en-US")}
            </strong>
          </article>
        ))}
      </div>

      {error && (
        <div className="dh-activity-error" role="alert">
          <p>
            {error}
            {result && " Showing last successful snapshot."}
          </p>

          <button
            type="button"
            onClick={() => setRetryKey((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {loading && (
        <p className="dh-activity-loading" role="status">
          {result
            ? "Refreshing activity..."
            : "Loading administrative activity..."}
        </p>
      )}

      {summary && (
        <div className="dh-activity-breakdown">
          <span>
            Account actions
            <strong>{summary.accountActions}</strong>
          </span>

          <span>
            Vacancy actions
            <strong>{summary.vacancyActions}</strong>
          </span>

          <span>
            Report actions
            <strong>{summary.reportActions}</strong>
          </span>
        </div>
      )}

      {result && (
        <div className="dh-activity-list">
          <h3>Recent actions</h3>

          {!result.logs.length ? (
            <div className="dh-activity-empty">
              <h3>No administrative activity yet</h3>

              <p>
                Recorded moderation decisions will appear here.
              </p>
            </div>
          ) : (
            result.logs.map((log) => {
              const action = ACTIONS[log.action] || {
                label: log.action,
                icon: "-",
                color: "neutral",
              };

              return (
                <article
                  className="dh-activity-item"
                  key={log.id}
                >
                  <div
                    className={`dh-activity-icon ${action.color}`}
                    aria-hidden="true"
                  >
                    {action.icon}
                  </div>

                  <div className="dh-activity-content">
                    <h3>{action.label}</h3>

                    <p>
                      {log.actorName}
                      {" - "}
                      {TARGETS[log.targetType] || log.targetType}
                    </p>
                  </div>

                  <time dateTime={log.createdAt}>
                    {formatDate(log.createdAt)}
                  </time>
                </article>
              );
            })
          )}
        </div>
      )}

      <div className="dh-activity-footer">
        Administrative actions are recorded for accountability.
        Full reasons and action details are available in Audit logs.
      </div>
    </section>
  );
}
