import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MessageButton from "../../components/MessageButton";
import ApplicationMessageButton from "../../components/ApplicationMessageButton";
import { useAuth } from "../../context/AuthContext";
import {
  getEmployerApplications,
  updateApplicationStatus,
  downloadApplicationCV,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_TRANSITIONS,
} from "../../utils/applicationApi";
import "../../App.css";

export default function EmployerApplicationsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      setLoading(true);
      setError("");
      setApplications([]);

      try {
        const data = await getEmployerApplications();

        if (active) {
          setApplications(data);
        }
      } catch (error) {
        if (!active) return;

        if (error.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }

        setError(
          error.message || "Unable to load applications."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadApplications();

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey, navigate]);

  async function handleStatusChange(application, status) {
    if (updatingId || status === application.status) return;

    const allowedStatuses =
      APPLICATION_STATUS_TRANSITIONS[application.status] || [];

    if (!allowedStatuses.includes(status)) {
      setError("This status transition is not allowed.");
      return;
    }

    if (["HIRED", "REJECTED"].includes(status)) {
      const confirmed = window.confirm(
        `Mark ${application.fullName} as ${
          APPLICATION_STATUS_LABELS[status]
        }? This decision cannot be reversed.`
      );

      if (!confirmed) return;
    }

    setUpdatingId(application.id);
    setError("");
    setMessage("");

    try {
      await updateApplicationStatus(application.id, status);

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? {
                ...item,
                status,
                statusLabel: APPLICATION_STATUS_LABELS[status],
              }
            : item
        )
      );

      setMessage("Application status updated successfully.");
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        error.message || "Unable to update application status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDownloadCV(application) {
    if (downloadingId) return;

    setDownloadingId(application.id);
    setError("");

    try {
      await downloadApplicationCV(
        application.id,
        application.cvName || "candidate-cv.pdf"
      );
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(error.message || "Unable to download CV.");
    } finally {
      setDownloadingId(null);
    }
  }

  const filteredApplications = applications.filter(
    (application) =>
      statusFilter === "ALL" ||
      application.status === statusFilter
  );

  return (
    <main className="employer-dashboard">
      <header className="employer-header">
        <div>
          <Link to="/employer" className="brand">
            <span className="brand-icon">&lt;/&gt;</span>
            <span>
              dev<span className="brand-accent">hire</span>
            </span>
          </Link>

          <p>Employer workspace</p>
        </div>

        <div className="dh-employer-header-actions">
          <MessageButton />

          <Link to="/employer" className="btn btn-ghost">
            &larr; Dashboard
          </Link>
        </div>
      </header>

      <section className="create-job-heading">
        <span className="section-kicker">
          EMPLOYER WORKSPACE
        </span>

        <h1>Manage applications.</h1>

        <p>
          Review candidates and keep track of your recruitment
          process.
        </p>
      </section>

      <section className="employer-content">
        <div className="employer-section-heading">
          <div>
            <h2>All applications</h2>

            <p>
              {applications.length}{" "}
              {applications.length === 1
                ? "application"
                : "applications"} received
            </p>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            disabled={
              loading ||
              Boolean(updatingId) ||
              Boolean(downloadingId)
            }
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            Refresh
          </button>
        </div>

        {message && (
          <p className="feedback" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="feedback" role="alert">
            {error}
          </p>
        )}

        {!loading && applications.length > 0 && (
          <div className="application-form">
            <label htmlFor="statusFilter">
              Filter by application status
            </label>

            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="ALL">All statuses</option>

              {Object.entries(APPLICATION_STATUS_LABELS).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>
        )}

        {loading ? (
          <div className="employer-empty-state">
            <h3>Loading applications...</h3>
            <p>Please wait while we retrieve your candidates.</p>
          </div>
        ) : applications.length === 0 ? (
          !error && (
            <div className="employer-empty-state">
              <h3>No applications yet</h3>

              <p>
                Applications submitted for your published jobs
                will appear here.
              </p>

              <Link
                to="/employer/jobs"
                className="btn btn-primary"
              >
                View your jobs
              </Link>
            </div>
          )
        ) : filteredApplications.length === 0 ? (
          <div className="employer-empty-state">
            <h3>No matching applications</h3>
            <p>Try selecting another recruitment status.</p>
          </div>
        ) : (
          <div className="applications-list">
            {filteredApplications.map((application) => {
              const allowedStatuses =
                APPLICATION_STATUS_TRANSITIONS[
                  application.status
                ] || [];

              return (
                <article
                  className="application-card"
                  key={application.id}
                >
                  <div>
                    <h2>{application.fullName}</h2>

                    <p className="company-name">
                      {application.jobRole} &middot;{" "}
                      {application.company}
                    </p>

                    <p>
                      Email: {application.email || "Unavailable"}
                    </p>

                    <p>
                      CV: {application.cvName || "Unavailable"}
                    </p>

                    {application.cvStored && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={Boolean(downloadingId)}
                        onClick={() =>
                          handleDownloadCV(application)
                        }
                      >
                        {downloadingId === application.id
                          ? "Downloading..."
                          : "Download CV"}
                      </button>
                    )}

                    <p>
                      Applied:{" "}
                      {application.appliedAt
                        ? new Date(
                            application.appliedAt
                          ).toLocaleDateString()
                        : "Unavailable"}
                    </p>

                    {application.coverLetter && (
                      <div>
                        <h3>Cover letter</h3>
                        <p>{application.coverLetter}</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`status-${application.id}`}>
                      Application status
                    </label>

                    <select
                      id={`status-${application.id}`}
                      className="application-status"
                      value={application.status}
                      disabled={
                        Boolean(updatingId) ||
                        allowedStatuses.length === 0
                      }
                      onChange={(event) =>
                        handleStatusChange(
                          application,
                          event.target.value
                        )
                      }
                    >
                      <option value={application.status}>
                        {APPLICATION_STATUS_LABELS[
                          application.status
                        ] || application.status}
                      </option>

                      {allowedStatuses.map((status) => (
                        <option key={status} value={status}>
                          {APPLICATION_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>

                    <ApplicationMessageButton
                      applicationId={application.id}
                      disabled={
                        Boolean(updatingId) ||
                        Boolean(downloadingId)
                      }
                    />

                    {allowedStatuses.length === 0 && (
                      <p className="company-name">
                        &#128274; This application is closed.
                        Its status can no longer be changed.
                      </p>
                    )}

                    {updatingId === application.id && (
                      <p role="status">Updating status...</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
