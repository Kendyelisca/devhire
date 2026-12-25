import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../utils/api";
import "./AdminReports.css";

const STATUSES = [
  "PENDING",
  "INVESTIGATING",
  "RESOLVED",
  "DISMISSED",
];

const CATEGORIES = [
  "SCAM",
  "SPAM",
  "DISCRIMINATION",
  "MISLEADING_INFORMATION",
  "INAPPROPRIATE_CONTENT",
  "OTHER",
];

const INITIAL_FILTERS = {
  search: "",
  status: "",
  category: "",
  page: 1,
};

function label(value) {
  if (!value) return "Not available";

  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (char) => char.toUpperCase());
}

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not yet";
}

function StatusBadge({ status }) {
  return (
    <span
      className={`dh-report-badge ${status?.toLowerCase() || ""}`}
    >
      {label(status)}
    </span>
  );
}

function ReportDetails({ reportId, onClose, onUpdated }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const requestLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadReport() {
      setLoading(true);
      setError("");

      try {
        const data = await apiRequest(
          `/admin/reports/${encodeURIComponent(reportId)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (!data.success || !data.report) {
          throw new Error("Invalid report response.");
        }

        if (active) setReport(data.report);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(err.message || "Unable to load report.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReport();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reportId, reloadKey]);

  const allowedDecisions =
    report?.status === "PENDING"
      ? ["INVESTIGATING"]
      : report?.status === "INVESTIGATING"
        ? ["RESOLVED", "DISMISSED"]
        : [];

  async function submitDecision(event) {
    event.preventDefault();

    if (
      requestLock.current ||
      !allowedDecisions.includes(decision) ||
      reason.trim().length < 5 ||
      reason.trim().length > 500
    ) {
      return;
    }

    requestLock.current = true;
    setSaving(true);
    setActionError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/admin/reports/${encodeURIComponent(reportId)}/status`,
        {
          method: "PATCH",
          cache: "no-store",
          body: JSON.stringify({
            status: decision,
            reason: reason.trim(),
          }),
        },
      );

      if (!result.success || !result.report) {
        throw new Error("Invalid investigation response.");
      }

      setDecision("");
      setReason("");
      setSuccess("Investigation status updated successfully.");
      setReloadKey((value) => value + 1);
      onUpdated();
    } catch (err) {
      setActionError(
        err.message || "Unable to update investigation.",
      );
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  return (
    <section
      className="dh-report-panel"
      aria-labelledby="report-details-heading"
    >
      <div className="dh-report-toolbar">
        <h2 id="report-details-heading">
          Investigation details
        </h2>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
        >
          Close
        </button>
      </div>

      {success && (
        <p className="dh-report-success" role="status">
          {success}
        </p>
      )}

      {loading ? (
        <p role="status">Loading investigation...</p>
      ) : error ? (
        <div role="alert">
          <p className="dh-report-error">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : report && (
        <>
          <div className="dh-report-profile">
            <div>
              <small>REPORTED VACANCY</small>
              <h2>{report.job?.title}</h2>
              <p>{report.job?.employer?.companyName}</p>
            </div>

            <StatusBadge status={report.status} />
          </div>

          <dl className="dh-report-details-grid">
            <div>
              <dt>Report ID</dt>
              <dd>{report.id}</dd>
            </div>

            <div>
              <dt>Category</dt>
              <dd>{label(report.category)}</dd>
            </div>

            <div>
              <dt>Reporter</dt>
              <dd>{report.reporter?.name}</dd>
            </div>

            <div>
              <dt>Reporter email</dt>
              <dd>{report.reporter?.email}</dd>
            </div>

            <div>
              <dt>Submitted</dt>
              <dd>{formatDate(report.createdAt)}</dd>
            </div>

            <div>
              <dt>Reviewer</dt>
              <dd>{report.reviewer?.name || "Unassigned"}</dd>
            </div>

            <div>
              <dt>Publication status</dt>
              <dd><StatusBadge status={report.job?.status} /></dd>
            </div>

            <div>
              <dt>Moderation status</dt>
              <dd>
                <StatusBadge status={report.job?.moderationStatus} />
              </dd>
            </div>

            <div>
              <dt>Total reports concerning this vacancy</dt>
              <dd>{report.relatedReports}</dd>
            </div>

            <div>
              <dt>Completed</dt>
              <dd>{formatDate(report.resolvedAt)}</dd>
            </div>
          </dl>

          <div className="dh-report-content">
            <h3>Report description</h3>
            <p>{report.description}</p>
          </div>

          <div className="dh-report-content">
            <h3>Vacancy description</h3>
            <p>{report.job?.description || "Not available"}</p>

            <h3>Vacancy requirements</h3>
            <p>{report.job?.requirements || "Not specified"}</p>
          </div>

          <div className="dh-report-content">
            <h3>Vacancy moderation</h3>

            <p>
              Investigation decisions do not automatically
              block or restore vacancies.
            </p>

            <a href="/admin?section=jobs">
              Open vacancy management
            </a>
          </div>

          <div className="dh-report-content">
            <h3>Administrative decision</h3>

            {allowedDecisions.length === 0 ? (
              <>
                <p>This investigation is complete.</p>

                {report.resolution && (
                  <p>{report.resolution}</p>
                )}
              </>
            ) : (
              <>
                <div className="dh-report-actions">
                  {allowedDecisions.map((status) => (
                    <button
                      type="button"
                      key={status}
                      className={`dh-report-action ${status.toLowerCase()}`}
                      disabled={saving}
                      aria-pressed={decision === status}
                      onClick={() => {
                        setDecision(status);
                        setReason("");
                        setActionError("");
                        setSuccess("");
                      }}
                    >
                      {status === "INVESTIGATING"
                        ? "Start investigation"
                        : status === "RESOLVED"
                          ? "Resolve report"
                          : "Dismiss report"}
                    </button>
                  ))}
                </div>

                {decision && (
                  <form
                    className="dh-report-decision"
                    onSubmit={submitDecision}
                  >
                    <label htmlFor="dh-report-reason">
                      Reason for {label(decision).toLowerCase()}
                    </label>

                    <textarea
                      id="dh-report-reason"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      minLength={5}
                      maxLength={500}
                      required
                      disabled={saving}
                      placeholder="Document the reason for your decision..."
                    />

                    <small>{reason.length}/500 characters</small>

                    <p>
                      This reason is private and will be
                      recorded in the administrative audit log.
                    </p>

                    <div className="dh-report-actions">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setDecision("");
                          setReason("");
                          setActionError("");
                        }}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="dh-report-primary"
                        disabled={
                          saving || reason.trim().length < 5
                        }
                      >
                        {saving ? "Saving..." : "Confirm decision"}
                      </button>
                    </div>
                  </form>
                )}

                {actionError && (
                  <p className="dh-report-error" role="alert">
                    {actionError}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="dh-report-content">
            <h3>Investigation history</h3>

            {!report.history?.length ? (
              <p>No administrative actions recorded yet.</p>
            ) : (
              <div className="dh-report-history">
                {report.history.map((entry) => (
                  <article key={entry.id}>
                    <strong>{label(entry.action)}</strong>
                    <small>
                      {entry.actorName} - {formatDate(entry.createdAt)}
                    </small>
                    <p>{entry.reason}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminReports() {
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
        const query = new URLSearchParams({
          page: String(filters.page),
          limit: "20",
        });

        if (filters.search.trim()) {
          query.set("search", filters.search.trim());
        }

        if (filters.status) {
          query.set("status", filters.status);
        }

        if (filters.category) {
          query.set("category", filters.category);
        }

        const data = await apiRequest(
          `/admin/reports?${query.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (
          !data.success ||
          !Array.isArray(data.reports) ||
          !data.summary ||
          !data.pagination
        ) {
          throw new Error("Invalid reporting response.");
        }

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(err.message || "Unable to load reports.");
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
    if (page < 1 || page > 10000) return;

    prepareRequest();
    setSelectedId(null);
    setFilters((current) => ({ ...current, page }));
  }

  function refresh() {
    prepareRequest();
    setRefreshKey((value) => value + 1);
  }

  const summary = result?.summary;
  const pagination = result?.pagination;

  const metrics = [
    ["Total reports", summary?.total],
    ["Pending review", summary?.pending],
    ["Investigating", summary?.investigating],
    ["Resolved", summary?.resolved],
    ["Dismissed", summary?.dismissed],
  ];

  return (
    <div className="dh-admin-reports">
      <div className="dh-report-metrics">
        {metrics.map(([name, value]) => (
          <article key={name}>
            <small>{name}</small>
            <strong>{value ?? "--"}</strong>
          </article>
        ))}
      </div>

      <section className="dh-report-panel">
        <div className="dh-report-toolbar">
          <div>
            <h2>Investigation queue</h2>
            <p>Review and manage submitted vacancy reports.</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="dh-report-filters">
          <input
            type="search"
            aria-label="Search reports"
            placeholder="Vacancy, company or reporter..."
            maxLength={120}
            value={filters.search}
            onChange={(event) =>
              updateFilter("search", event.target.value)
            }
          />

          <select
            aria-label="Report status"
            value={filters.status}
            onChange={(event) =>
              updateFilter("status", event.target.value)
            }
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>

          <select
            aria-label="Report category"
            value={filters.category}
            onChange={(event) =>
              updateFilter("category", event.target.value)
            }
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {label(category)}
              </option>
            ))}
          </select>

          <button
            type="button"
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
          <p className="dh-report-empty" role="status">
            Loading reports...
          </p>
        ) : error ? (
          <div className="dh-report-empty" role="alert">
            <p className="dh-report-error">{error}</p>
            <button type="button" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : !result?.reports.length ? (
          <div className="dh-report-empty">
            <h3>No matching reports</h3>
            <p>Submitted reports will appear here.</p>
          </div>
        ) : (
          <div className="dh-report-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Vacancy</th>
                  <th>Category</th>
                  <th>Reporter</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {result.reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <strong>{report.job?.title}</strong>
                      <small>{report.job?.employer?.companyName}</small>
                    </td>
                    <td>{label(report.category)}</td>
                    <td>
                      <strong>{report.reporter?.name}</strong>
                      <small>{report.reporter?.email}</small>
                    </td>
                    <td><StatusBadge status={report.status} /></td>
                    <td>{formatDate(report.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedId(report.id)}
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
          <div className="dh-report-pagination">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => changePage(filters.page - 1)}
            >
              Previous
            </button>

            <span>
              Page {filters.page} of {Math.max(1, pagination.totalPages)}
              {" - "}{pagination.total} reports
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
        <ReportDetails
          key={selectedId}
          reportId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={refresh}
        />
      )}
    </div>
  );
}
