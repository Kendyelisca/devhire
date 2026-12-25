import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MessageButton from "../components/MessageButton";
import ApplicationMessageButton from "../components/ApplicationMessageButton";
import { useAuth } from "../context/AuthContext";
import {
  getDeveloperApplications,
  withdrawApplication,
  canWithdrawApplication,
  APPLICATION_STATUS_LABELS,
} from "../utils/applicationApi";
import "../App.css";

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      setLoading(true);
      setError("");
      setApplications([]);

      try {
        const data = await getDeveloperApplications();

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
          error.message || "Unable to load your applications."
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

  async function handleWithdraw(application) {
    if (
      withdrawingId ||
      !canWithdrawApplication(application.status)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Withdraw your application for ${application.jobRole}? ` +
      "You will not be able to reapply for this vacancy."
    );

    if (!confirmed) return;

    setWithdrawingId(application.id);
    setError("");
    setMessage("");

    try {
      await withdrawApplication(application.id);

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? {
                ...item,
                status: "WITHDRAWN",
                statusLabel: "Withdrawn",
              }
            : item
        )
      );

      setMessage("Your application has been withdrawn.");
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        error.message || "Unable to withdraw your application."
      );
    } finally {
      setWithdrawingId(null);
    }
  }

  const activeApplications = applications.filter((application) =>
    canWithdrawApplication(application.status)
  ).length;

  return (
    <main className="job-details-page">
      <section className="job-details">
        <Link to="/jobs" className="back-link">
          &larr; Back to jobs
        </Link>

        <span className="section-kicker">
          YOUR DEVHIRE ACCOUNT
        </span>

        <div className="dh-application-page-heading">
          <h1>My Applications</h1>
          <MessageButton />
        </div>

        <p className="company-name">
          Track the opportunities you've applied for.
        </p>

        {message && (
          <p className="feedback" role="status">
            {message}
          </p>
        )}

        {error && (
          <div>
            <p className="feedback" role="alert">
              {error}
            </p>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={loading || Boolean(withdrawingId)}
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="applications-empty">
            <h2>Loading applications...</h2>
            <p>Please wait while we retrieve your applications.</p>
          </div>
        ) : applications.length === 0 ? (
          !error && (
            <div className="applications-empty">
              <h2>No applications yet</h2>

              <p>
                You haven't applied for any jobs.
                Explore opportunities and submit your first application!
              </p>

              <Link to="/jobs" className="apply-button">
                Explore jobs &rarr;
              </Link>
            </div>
          )
        ) : (
          <>
            <p className="company-name">
              {applications.length} total applications
              &nbsp;&middot;&nbsp;
              {activeApplications} active
            </p>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={Boolean(withdrawingId)}
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              Refresh applications
            </button>

            <div className="applications-list">
              {applications.map((application) => (
                <article
                  className="application-card"
                  key={application.id}
                >
                  <div>
                    <h2>{application.jobRole}</h2>

                    <p className="company-name">
                      {application.company}
                    </p>

                    <p>
                      CV: {application.cvName || "Not available"}
                    </p>

                    <p>
                      Applied:{" "}
                      {application.appliedAt
                        ? new Date(
                            application.appliedAt
                          ).toLocaleDateString()
                        : "Date unavailable"}
                    </p>

                    {application.coverLetter && (
                      <div>
                        <h3>Cover letter</h3>
                        <p>{application.coverLetter}</p>
                      </div>
                    )}

                    <Link
                      to={`/jobs/${application.jobId}`}
                      className="back-link"
                    >
                      View vacancy &rarr;
                    </Link>
                  </div>

                  <div>
                    <span className="application-status">
                      {APPLICATION_STATUS_LABELS[
                        application.status
                      ] || application.status}
                    </span>

                    <ApplicationMessageButton
                      applicationId={application.id}
                      disabled={Boolean(withdrawingId)}
                    />

                    {canWithdrawApplication(application.status) && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={Boolean(withdrawingId)}
                        onClick={() => handleWithdraw(application)}
                      >
                        {withdrawingId === application.id
                          ? "Withdrawing..."
                          : "Withdraw application"}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
