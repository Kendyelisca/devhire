import { useEffect, useState } from "react";

import {
  getAdminAuditLogs,
  getAdminAuditLogDetails,
} from "../../utils/adminApi";

import "./AdminAuditLogs.css";

const ACTIONS = {
  USER_SUSPENDED: "User suspended",
  USER_REACTIVATED: "User reactivated",
  JOB_BLOCKED: "Vacancy blocked",
  JOB_RESTORED: "Vacancy restored",
  REPORT_INVESTIGATING: "Investigation started",
  REPORT_RESOLVED: "Report resolved",
  REPORT_DISMISSED: "Report dismissed",
};

const INITIAL_FILTERS = {
  search: "",
  action: "",
  targetType: "",
  from: "",
  to: "",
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

function dateBoundary(value, nextDay = false) {
  if (!value) return "";

  const date = new Date(`${value}T00:00:00`);

  if (nextDay) {
    date.setDate(date.getDate() + 1);
  }

  return date.toISOString();
}

function ActionBadge({ action }) {
  return (
    <span
      className={`dh-audit-badge ${action?.toLowerCase() || ""}`}
    >
      {ACTIONS[action] || action}
    </span>
  );
}

function AuditDetails({ logId, onClose }) {
  const [log, setLog] = useState(null);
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
        const data = await getAdminAuditLogDetails(logId, {
          signal: controller.signal,
        });

        if (active) setLog(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(err.message || "Unable to load audit record.");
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
  }, [logId, reloadKey]);

  return (
    <section className="dh-audit-panel">
      <div className="dh-audit-toolbar">
        <h2>Audit record details</h2>

        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>

      {loading ? (
        <p role="status">Loading audit record...</p>
      ) : error ? (
        <div role="alert">
          <p className="dh-audit-error">{error}</p>

          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : log && (
        <>
          <div className="dh-audit-record-heading">
            <small>ADMINISTRATIVE ACTION</small>
            <h2>{ACTIONS[log.action] || log.action}</h2>
            <p>{formatDate(log.createdAt)}</p>
          </div>

          <dl className="dh-audit-details-grid">
            <div>
              <dt>Audit record ID</dt>
              <dd>{log.id}</dd>
            </div>

            <div>
              <dt>Administrator</dt>
              <dd>{log.actorName}</dd>
            </div>

            <div>
              <dt>Administrator ID</dt>
              <dd>{log.actorId || "Deleted account"}</dd>
            </div>

            <div>
              <dt>Action</dt>
              <dd><ActionBadge action={log.action} /></dd>
            </div>

            <div>
              <dt>Target type</dt>
              <dd>{log.targetType}</dd>
            </div>

            <div>
              <dt>Target ID</dt>
              <dd>{log.targetId}</dd>
            </div>
          </dl>

          <div className="dh-audit-content">
            <h3>Administrative reason</h3>
            <p>{log.reason}</p>
          </div>

          <div className="dh-audit-content">
            <h3>Action metadata</h3>

            {log.metadata ? (
              <pre>{JSON.stringify(log.metadata, null, 2)}</pre>
            ) : (
              <p>No additional metadata recorded.</p>
            )}
          </div>

          <div className="dh-audit-readonly">
            This record is read-only. Administrative actions
            cannot be modified or deleted through this dashboard.
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminAuditLogs() {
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
        if (
          filters.from &&
          filters.to &&
          filters.from > filters.to
        ) {
          throw new Error("The end date must not precede the start date.");
        }

        const data = await getAdminAuditLogs({
          ...filters,
          from: dateBoundary(filters.from),
          to: dateBoundary(filters.to, true),
          limit: 20,
          signal: controller.signal,
        });

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(err.message || "Unable to load audit logs.");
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

  function refresh() {
    prepareRequest();
    setRefreshKey((value) => value + 1);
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

  const metrics = [
    ["Total actions", summary?.total],
    ["Last 24 hours", summary?.recent24Hours],
    ["Last 7 days", summary?.recent7Days],
    ["Account actions", summary?.accountActions],
    ["Vacancy actions", summary?.vacancyActions],
    ["Report actions", summary?.reportActions],
  ];

  return (
    <div className="dh-admin-audit">
      <div className="dh-audit-metrics">
        {metrics.map(([name, value]) => (
          <article key={name}>
            <small>{name}</small>
            <strong>{value ?? "--"}</strong>
          </article>
        ))}
      </div>

      <section className="dh-audit-panel">
        <div className="dh-audit-toolbar">
          <div>
            <h2>Administrative activity</h2>
            <p>
              Review recorded administrative decisions
              across the platform.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="dh-audit-filters">
          <label>
            Search
            <input
              type="search"
              placeholder="Administrator or reason..."
              maxLength={120}
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
            />
          </label>

          <label>
            Action
            <select
              value={filters.action}
              onChange={(event) =>
                updateFilter("action", event.target.value)
              }
            >
              <option value="">All actions</option>

              {Object.entries(ACTIONS).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Target
            <select
              value={filters.targetType}
              onChange={(event) =>
                updateFilter("targetType", event.target.value)
              }
            >
              <option value="">All targets</option>
              <option value="USER">User accounts</option>
              <option value="JOB">Vacancies</option>
              <option value="JOB_REPORT">Reports</option>
            </select>
          </label>

          <label>
            From
            <input
              type="date"
              value={filters.from}
              onChange={(event) =>
                updateFilter("from", event.target.value)
              }
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={filters.to}
              onChange={(event) =>
                updateFilter("to", event.target.value)
              }
            />
          </label>

          <button
            type="button"
            onClick={() => {
              prepareRequest();
              setSelectedId(null);
              setFilters({ ...INITIAL_FILTERS });
            }}
          >
            Reset filters
          </button>
        </div>

        {loading ? (
          <p className="dh-audit-empty" role="status">
            Loading administrative activity...
          </p>
        ) : error ? (
          <div className="dh-audit-empty" role="alert">
            <p className="dh-audit-error">{error}</p>

            <button type="button" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : !result?.logs.length ? (
          <div className="dh-audit-empty">
            <h3>No matching audit records</h3>
            <p>Recorded administrative actions will appear here.</p>
          </div>
        ) : (
          <div className="dh-audit-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Administrator</th>
                  <th>Target</th>
                  <th>Reason</th>
                  <th>Date and time</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {result.logs.map((log) => (
                  <tr key={log.id}>
                    <td><ActionBadge action={log.action} /></td>
                    <td>{log.actorName}</td>
                    <td>{log.targetType}</td>
                    <td>
                      <span className="dh-audit-reason">
                        {log.reason}
                      </span>
                    </td>
                    <td>{formatDate(log.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedId(log.id)}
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
          <div className="dh-audit-pagination">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => changePage(filters.page - 1)}
            >
              Previous
            </button>

            <span>
              Page {filters.page} of {Math.max(1, pagination.totalPages)}
              {" - "}{pagination.total} records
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
        <AuditDetails
          key={selectedId}
          logId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
