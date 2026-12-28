import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import MainNavbar from "../components/MainNavbar";
import { useAuth } from "../context/AuthContext";

import {
  getMyJobReports,
  REPORT_CATEGORIES,
  REPORT_STATUS_LABELS,
} from "../utils/jobReportApi";

import "./MyReportsPage.css";

function formatDate(value) {
  return value
    ? new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not yet";
}

function ReportHistory() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadReports() {
      setLoading(true);
      setError("");
      setResult(null);

      try {
        const data = await getMyJobReports({
          page,
          limit: 20,
          signal: controller.signal,
        });

        if (active) setResult(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load your reports.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReports();

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadKey]);

  function refresh() {
    setLoading(true);
    setError("");
    setResult(null);
    setReloadKey((value) => value + 1);
  }

  function changePage(nextPage) {
    if (nextPage < 1 || nextPage > 10000) return;

    setLoading(true);
    setResult(null);
    setPage(nextPage);
  }

  const reports = result?.reports || [];
  const pagination = result?.pagination;

  return (
    <main className="jobs-section dh-my-reports">
      <Link to="/jobs" className="back-link">
        &larr; Explore opportunities
      </Link>

      <header className="section-heading dh-my-reports-header">
        <div>
          <span className="section-kicker">
            TRUST AND SAFETY
          </span>

          <h1>My <span className="gradient-text">reports.</span></h1>

          <p>
            Track the reports you have submitted
            and their investigation progress.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={refresh}
          disabled={loading}
        >
          Refresh
        </button>
      </header>

      <div className="dh-my-reports-privacy">
        <strong>Your reports are private.</strong>

        <p>
          Employers cannot access your identity or
          submitted reports through this system.
          Our administration team reviews each report.
        </p>
      </div>

      {loading ? (
        <div className="dh-my-reports-empty" role="status">
          Loading your reports...
        </div>
      ) : error ? (
        <div className="dh-my-reports-empty" role="alert">
          <p>{error}</p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={refresh}
          >
            Try again
          </button>
        </div>
      ) : reports.length === 0 ? (
        <div className="dh-my-reports-empty">
          <h2>No reports yet.</h2>

          <p>
            Reports submitted from vacancy pages
            will appear here.
          </p>

          <Link to="/jobs" className="btn btn-primary">
            Explore opportunities
          </Link>
        </div>
      ) : (
        <div className="dh-my-reports-list">
          {reports.map((report) => (
            <article
              className="dh-my-report-card"
              key={report.id}
            >
              <div className="dh-my-report-top">
                <div>
                  <span className="dh-my-report-company">
                    {report.job?.employer?.companyName}
                  </span>

                  <h2>
                    {report.job?.title || "Vacancy"}
                  </h2>
                </div>

                <span
                  className={`dh-my-report-status ${report.status.toLowerCase()}`}
                >
                  {REPORT_STATUS_LABELS[report.status] ||
                    report.status}
                </span>
              </div>

              <div className="dh-my-report-category">
                {REPORT_CATEGORIES.find(
                  (item) =>
                    item.value === report.category,
                )?.label || report.category}
              </div>

              <p className="dh-my-report-description">
                {report.description}
              </p>

              <div className="dh-my-report-dates">
                <span>
                  Submitted: {formatDate(report.createdAt)}
                </span>

                <span>
                  Updated: {formatDate(report.updatedAt)}
                </span>

                {report.resolvedAt && (
                  <span>
                    Completed: {formatDate(report.resolvedAt)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && pagination && (
        <div className="dh-my-reports-pagination">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!pagination.hasPreviousPage}
            onClick={() => changePage(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(1, pagination.totalPages)}
          </span>

          <button
            type="button"
            className="btn btn-ghost"
            disabled={
              !pagination.hasNextPage || page >= 10000
            }
            onClick={() => changePage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}

export default function MyReportsPage() {
  const { user } = useAuth();

  return (
    <div className="app">
      <MainNavbar />

      {user?.role === "candidate" && (
        <ReportHistory key={user.id} />
      )}
    </div>
  );
}
