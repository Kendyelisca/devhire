import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../../App.css";
import { getEmployerJobs, deleteJob } from "../../utils/jobApi";

export default function ManageJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      try {
        const data = await getEmployerJobs();

        if (active) {
          setJobs(data);
        }
      } catch (error) {
        if (active) {
          setError(error.message || "Unable to load jobs.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (jobId) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this job? It will no longer appear on the public job board.",
    );

    if (!confirmed) return;

    setDeletingId(jobId);
    setError("");

    try {
      await deleteJob(jobId);

      setJobs((currentJobs) => currentJobs.filter((job) => job.id !== jobId));
    } catch (error) {
      setError(error.message || "Unable to delete job.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="employer-dashboard">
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

        <Link to="/employer" className="btn btn-ghost">
          ← Dashboard
        </Link>
      </header>

      <section className="create-job-heading">
        <span className="section-kicker">EMPLOYER WORKSPACE</span>
        <h1>Manage your jobs.</h1>
        <p>Keep track of your published developer opportunities.</p>
      </section>

      <section className="employer-content">
        <div className="employer-section-heading">
          <div>
            <h2>Your opportunities</h2>
            <p>
              {loading
                ? "Loading your jobs..."
                : `${jobs.length} ${jobs.length === 1 ? "job" : "jobs"} listed`}
            </p>
          </div>

          <Link to="/employer/jobs/new" className="btn btn-primary">
            + Post a job
          </Link>
        </div>

        {error && (
          <p className="create-job-error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="employer-empty-state">
            <h3>Loading your jobs...</h3>
            <p>Please wait while we retrieve your opportunities.</p>
          </div>
        ) : jobs.length > 0 ? (
          <div className="managed-jobs-list">
            {jobs.map((job) => (
              <article className="managed-job-card" key={job.id}>
                <div className="managed-job-info">
                  <div className="company-logo purple">{job.initials}</div>

                  <div>
                    <h3>{job.role}</h3>

                    <p>
                      {job.company} · {job.location}
                    </p>

                    <div className="job-tags">
                      {job.tags.map((tag, index) => (
                        <span key={`${tag}-${index}`}>{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="managed-job-actions">
                  <span className="job-type">{job.type}</span>

                  <span className="application-status">
                    {job.status
                      ? job.status.charAt(0) + job.status.slice(1).toLowerCase()
                      : "Unknown"}
                  </span>

                  {job.status === "PUBLISHED" && (
                    <Link to={`/jobs/${job.id}`} className="view-all">
                      View ↗
                    </Link>
                  )}

                  <button
                    type="button"
                    className="delete-job-button"
                    disabled={deletingId !== null}
                    onClick={() => handleDelete(job.id)}
                  >
                    {deletingId === job.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : !error ? (
          <div className="employer-empty-state">
            <h3>No jobs yet</h3>
            <p>Your published opportunities will appear here.</p>

            <Link to="/employer/jobs/new" className="btn btn-primary">
              Create your first job
            </Link>
          </div>
        ) : null}
      </section>
    </main>
  );
}
