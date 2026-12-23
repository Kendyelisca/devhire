import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getJobById } from "../utils/jobApi";
import { submitApplication } from "../utils/applicationApi";
import "../App.css";

export default function ApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [cv, setCv] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadJob() {
      setLoading(true);
      setLoadError("");
      setJob(null);
      setError("");
      setCv(null);
      setCoverLetter("");

      try {
        const data = await getJobById(id);

        if (active) {
          setJob(data);
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error.message || "Unable to load this vacancy."
          );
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

  function handleFileChange(event) {
    const file = event.target.files[0] || null;

    setError("");
    setCv(null);

    if (!file) return;

    if (
      !file.name.toLowerCase().endsWith(".pdf") ||
      (file.type && file.type !== "application/pdf")
    ) {
      setError("Please upload a PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Your CV must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("Your CV file is empty.");
      event.target.value = "";
      return;
    }

    setCv(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (!user || user.role !== "candidate") {
      setError("Please sign in with a candidate account.");
      return;
    }

    if (!cv) {
      setError("Please upload your CV.");
      return;
    }

    if (!job || job.id !== id) {
      setError("This vacancy is unavailable.");
      return;
    }

    setIsSubmitting(true);

    try {
      await submitApplication(job.id, cv, coverLetter);

      navigate("/applications", {
        replace: true,
      });
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      if (error.status === 409) {
        setError("You have already applied for this vacancy.");
        return;
      }

      setError(
        error.message ||
          "Unable to submit your application. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="job-details-page">
        <section className="job-details">
          <h1>Loading opportunity...</h1>
          <p>Please wait while we retrieve the vacancy.</p>

          <Link to="/jobs" className="back-link">
            Back to jobs
          </Link>
        </section>
      </main>
    );
  }

  if (loadError || !job || job.id !== id) {
    return (
      <main className="job-details-page">
        <section className="job-details">
          <h1>Job unavailable</h1>

          <p role="alert">
            {loadError || "This opportunity is no longer available."}
          </p>

          <Link to="/jobs" className="back-link">
            Back to jobs
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="job-details-page">
      <section className="job-details">
        <Link to={`/jobs/${job.id}`} className="back-link">
          &larr; Back to job details
        </Link>

        <span className="section-kicker">
          DEVHIRE APPLICATION
        </span>

        <h1>Apply for {job.role}</h1>

        <p className="company-name">
          {job.company} &middot; {job.location}
        </p>

        <form
          className="application-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="fullName">Full name</label>

          <input
            id="fullName"
            name="fullName"
            value={user?.name || ""}
            readOnly
          />

          <label htmlFor="email">Email address</label>

          <input
            id="email"
            name="email"
            type="email"
            value={user?.email || ""}
            readOnly
          />

          <label htmlFor="cv">
            Upload your CV (PDF - Max 5 MB)
          </label>

          <input
            id="cv"
            name="cv"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            disabled={isSubmitting}
            required
          />

          {cv && (
            <p className="company-name">
              Selected: {cv.name} &middot;{" "}
              {(cv.size / 1024).toFixed(1)} KB
            </p>
          )}

          <label htmlFor="coverLetter">
            Cover letter (optional)
          </label>

          <textarea
            id="coverLetter"
            name="coverLetter"
            value={coverLetter}
            onChange={(event) =>
              setCoverLetter(event.target.value)
            }
            placeholder="Tell the employer why you're a good fit..."
            rows="6"
            maxLength={10000}
            disabled={isSubmitting}
          />

          <p className="company-name">
            {coverLetter.length.toLocaleString()} / 10,000 characters
          </p>

          {error && (
            <p className="feedback" role="alert">
              {error}
            </p>
          )}

          <button
            className="apply-button"
            type="submit"
            disabled={isSubmitting || !cv}
          >
            {isSubmitting
              ? "Submitting..."
              : "Submit application"}
          </button>
        </form>

        <p className="demo-note">
          Your account name, email address, CV and cover letter
          will be shared with the employer for recruitment purposes.
        </p>
      </section>
    </main>
  );
}
