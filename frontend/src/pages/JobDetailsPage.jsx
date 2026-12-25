import ReportJob from "../components/ReportJob";
import SaveJobButton from "../components/SaveJobButton";
import { useSavedJobs } from "../context/SavedJobsContext";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJobById } from "../utils/jobApi";
import { useAuth } from "../context/AuthContext";
import sampleJobs from "../data/jobs";

export default function JobDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const {
    error: savedError,
    loading: savedLoading,
    refreshSavedJobs,
  } = useSavedJobs();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadJob() {
      setLoading(true);
      setError("");
      setJob(null);

      try {
        const sampleJob = sampleJobs.find((item) => item.id === id);

        if (sampleJob) {
          if (active) {
            setJob({
              ...sampleJob,
              isDemo: true,
            });
          }

          return;
        }

        const data = await getJobById(id);

        if (active) {
          setJob(data);
        }
      } catch (error) {
        if (active) {
          setError(error.message || "Unable to load this vacancy.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJob();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="job-details-page">
        <h1>Loading opportunity...</h1>
        <p>Please wait while we retrieve the job details.</p>

        <Link to="/jobs">← Back to jobs</Link>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="job-details-page">
        <h1>Job unavailable</h1>

        <p role="alert">
          {error || "This opportunity is no longer available."}
        </p>

        <Link to="/jobs">← Back to jobs</Link>
      </main>
    );
  }

  return (
    <main className="job-details-page">
      <Link to="/jobs" className="back-link">
        ← Back to opportunities
      </Link>

      <section className="job-details">
        <span className="section-kicker">JOB DETAILS</span>

        <div className="job-card-top">
          <div className={`company-logo ${job.color || "purple"}`}>
            {job.initials}
          </div>

          <div className="job-card-actions">
            <span className="job-type">{job.type}</span>
            <SaveJobButton job={job} />
          </div>
        </div>

        <h1>{job.role}</h1>

        {savedError && user?.role === "candidate" && (
          <div className="create-job-error" role="alert">
            <p>{savedError}</p>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={refreshSavedJobs}
              disabled={savedLoading}
            >
              Retry
            </button>
          </div>
        )}

        <p className="company-name">
          {job.company} · {job.location}
        </p>

        {job.geographicLocation && <p>Location: {job.geographicLocation}</p>}

        <h2>{job.salary}</h2>

        {job.currency && <p>Currency: {job.currency}</p>}

        {job.experienceLevel && (
          <p>
            Experience level:{" "}
            {job.experienceLevel.charAt(0) +
              job.experienceLevel.slice(1).toLowerCase()}
          </p>
        )}

        <div className="job-tags">
          {job.tags.map((tag, index) => (
            <span key={`${tag}-${index}`}>{tag}</span>
          ))}
        </div>

        <h2>About the role</h2>
        <p>{job.description}</p>

        {job.responsibilities?.length > 0 && (
          <>
            <h2>Responsibilities</h2>

            <ul>
              {job.responsibilities.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}

        {job.requirements?.length > 0 && (
          <>
            <h2>Requirements</h2>

            <ul>
              {job.requirements.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}

        {job.isDemo ? (
          <p className="demo-note">
            Demo listing only. This is not a verified vacancy, and applications
            are not available.
          </p>
        ) : (
          <>
            <p className="demo-note">
              Published by {job.company}. This listing has not been
              independently verified by DevHire.
            </p>

            {!user ? (
              <Link to="/login" className="apply-button">
                Sign in to apply &rarr;
              </Link>
            ) : user.role === "candidate" ? (
              <Link
                to={`/jobs/${job.id}/apply`}
                className="apply-button"
              >
                Apply now &rarr;
              </Link>
            ) : (
              <p className="demo-note">
                Applications are available to candidate accounts only.
              </p>
            )}
          </>
        )}

        {!job.isDemo && (
          <ReportJob
            jobId={job.id}
            jobTitle={job.role}
          />
        )}
      </section>
    </main>
  );
}
