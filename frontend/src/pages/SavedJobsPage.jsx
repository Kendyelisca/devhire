import { Link } from "react-router-dom";
import MainNavbar from "../components/MainNavbar";
import SaveJobButton from "../components/SaveJobButton";
import { useSavedJobs } from "../context/SavedJobsContext";
import "../App.css";

export default function SavedJobsPage() {
  const {
    savedJobs,
    loading,
    error,
    refreshSavedJobs,
  } = useSavedJobs();

  return (
    <div className="app">
      <MainNavbar />

      <main>
        <section className="jobs-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                CANDIDATE WORKSPACE
              </span>

              <h1>
                Your saved{" "}
                <span className="gradient-text">
                  opportunities.
                </span>
              </h1>

              <p>
                Keep track of the roles that match your
                ambitions and revisit them whenever
                you're ready.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={refreshSavedJobs}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {error && (
            <p className="create-job-error" role="alert">
              {error}
            </p>
          )}

          <p className="search-summary" aria-live="polite">
            {loading
              ? "Loading saved opportunities..."
              : `${savedJobs.length} saved ${
                  savedJobs.length === 1
                    ? "opportunity"
                    : "opportunities"
                }`}
          </p>

          {loading ? (
            <p className="no-results">
              Loading your saved jobs...
            </p>
          ) : savedJobs.length === 0 ? (
            !error && (
              <div className="employer-empty-state">
                <h3>No saved opportunities yet.</h3>

                <p>
                  Save jobs that interest you and find
                  them here whenever you need them.
                </p>

                <Link
                  to="/jobs"
                  className="btn btn-primary"
                >
                  Explore opportunities &rarr;
                </Link>
              </div>
            )
          ) : (
            <div className="job-grid">
              {savedJobs.map((job) => (
                <article
                  className="job-card"
                  key={job.id}
                >
                  <div className="job-card-top">
                    <div
                      className={`company-logo ${
                        job.color || "purple"
                      }`}
                    >
                      {job.initials}
                    </div>

                    <div className="job-card-actions">
                      <span className="job-type">
                        {job.type}
                      </span>

                      <SaveJobButton job={job} />
                    </div>
                  </div>

                  <h3>{job.role}</h3>

                  <p className="company-name">
                    {job.company} &middot; {job.location}
                  </p>

                  {job.geographicLocation && (
                    <p className="company-name">
                      {job.geographicLocation}
                    </p>
                  )}

                  <div className="job-tags">
                    {job.tags.map((tag, index) => (
                      <span key={`${tag}-${index}`}>
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="job-card-bottom">
                    <strong>{job.salary}</strong>

                    <Link
                      to={`/jobs/${job.id}`}
                      className="apply-button"
                      aria-label={`View ${job.role} at ${job.company}`}
                    >
                      {"\u2197"}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="demo-note">
            Only currently available opportunities are
            displayed. Employer-published listings are
            not independently verified by DevHire.
          </p>

          <Link to="/jobs">
            &larr; Back to all opportunities
          </Link>
        </section>
      </main>
    </div>
  );
}
