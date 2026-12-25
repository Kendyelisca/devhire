import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import "../../App.css";

import {
  buildJobPayload,
  getEmployerJobById,
  getJobStatusLabel,
  updateJob,
} from "../../utils/jobApi";

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function createFormData(job) {
  return {
    role: job.title || "",
    type: job.type || "Full-time",
    location: job.location || "Remote",
    geographicLocation: job.geographicLocation || "",
    salary: job.salaryDisplay || "",
    currency: job.currency || "USD",
    experienceLevel: job.experienceLevel || "JUNIOR",
    tags: (job.tags || []).join(", "),
    description: job.description || "",
    responsibilities: (job.responsibilities || []).join("\n"),
    requirements: (job.requirements || []).join("\n"),
    expiresAt: toLocalDateTime(job.expiresAt),
  };
}

const fieldMap = {
  role: "title",
  type: "employmentType",
  location: "workplaceType",
  geographicLocation: "location",
  salary: "salaryDisplay",
  currency: "currency",
  experienceLevel: "experienceLevel",
  tags: "tags",
  description: "description",
  responsibilities: "responsibilities",
  requirements: "requirements",
  expiresAt: "expiresAt",
};

export default function EditJobPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [formData, setFormData] = useState(null);
  const [initialForm, setInitialForm] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const submittingRef = useRef(false);
  const activeRequestRef = useRef(null);

  useEffect(() => {
    let active = true;
    const request = {};
    activeRequestRef.current = request;

    submittingRef.current = false;
    setIsSubmitting(false);
    setLoading(true);
    setLoadError("");
    setError("");
    setJob(null);
    setFormData(null);
    setInitialForm(null);

    async function loadJob() {
      try {
        const result = await getEmployerJobById(id);

        if (!active) return;

        const values = createFormData(result);

        setJob(result);
        setFormData(values);
        setInitialForm(values);
      } catch (err) {
        if (!active) return;

        if (err.status === 401) {
          setLoadError("Your session has expired. Please sign in again.");
        } else if (err.status === 404) {
          setLoadError("This vacancy could not be found.");
        } else if (err.status === 403) {
          setLoadError("You do not have permission to access this vacancy.");
        } else {
          setLoadError(err.message || "Unable to load vacancy.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadJob();

    return () => {
      active = false;

      if (activeRequestRef.current === request) {
        activeRequestRef.current = null;
      }
    };
  }, [id, retryKey]);

  const archived = job?.status === "ARCHIVED";

  const hasChanges =
    formData &&
    initialForm &&
    Object.keys(fieldMap).some(
      (key) => formData[key] !== initialForm[key]
    );

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      submittingRef.current ||
      archived ||
      !hasChanges ||
      job?.id !== id
    ) {
      return;
    }

    const request = activeRequestRef.current;

    if (!request) return;

    setError("");

    if (formData.role.trim().length < 2) {
      setError("Please enter a valid job title.");
      return;
    }

    if (formData.description.trim().length < 10) {
      setError("The job description must contain at least 10 characters.");
      return;
    }

    try {
      submittingRef.current = true;
      setIsSubmitting(true);

      const changedFields = Object.keys(fieldMap).filter(
        (key) => formData[key] !== initialForm[key]
      );

      const values = { ...formData };

      if (!changedFields.includes("expiresAt")) {
        delete values.expiresAt;
      }

      const fullPayload = buildJobPayload(values);
      const payload = {};

      for (const field of changedFields) {
        const apiField = fieldMap[field];

        if (fullPayload[apiField] !== undefined) {
          payload[apiField] = fullPayload[apiField];
        }
      }

      if (
        payload.expiresAt &&
        new Date(payload.expiresAt).getTime() <= Date.now()
      ) {
        throw new Error(
          "Please select a future application deadline."
        );
      }

      if (Object.keys(payload).length === 0) {
        throw new Error("No valid changes to save.");
      }

      await updateJob(id, payload);

      if (activeRequestRef.current !== request) return;

      navigate("/employer/jobs", { replace: true });
    } catch (err) {
      if (activeRequestRef.current !== request) return;

      if (err.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (err.status === 404) {
        setError("This vacancy is no longer available for editing.");
      } else if (err.status === 409) {
        setError("The vacancy has changed. Reload it and try again.");
      } else {
        const details = Array.isArray(err.details)
          ? err.details
              .map((item) => `${item.field}: ${item.message}`)
              .join(" ")
          : "";

        setError(
          details || err.message || "Unable to save vacancy changes."
        );
      }
    } finally {
      if (activeRequestRef.current === request) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  }

  function handleCancel(event) {
    if (
      hasChanges &&
      !window.confirm("Discard your unsaved changes?")
    ) {
      event.preventDefault();
    }
  }

  return (
    <main className="employer-dashboard">
      <header className="employer-header">
        <Link to="/" className="brand">
          <span className="brand-icon">&lt;/&gt;</span>
          <span>devhire</span>
        </Link>

        <Link
          to="/employer/jobs"
          className="btn btn-ghost"
          onClick={handleCancel}
        >
          Back to jobs
        </Link>
      </header>

      <section className="create-job-heading">
        <span className="section-kicker">
          EMPLOYER WORKSPACE
        </span>

        <h1>Edit your opportunity.</h1>

        <p>
          Update your vacancy and keep your job information current.
        </p>
      </section>

      {loading && (
        <section className="employer-content">
          <div className="employer-empty-state">
            <h3>Loading vacancy...</h3>
            <p>Retrieving your job information.</p>
          </div>
        </section>
      )}

      {!loading && loadError && (
        <section className="employer-content">
          <div className="employer-empty-state">
            <h3>Unable to load vacancy</h3>
            <p role="alert">{loadError}</p>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRetryKey((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        </section>
      )}

      {!loading && !loadError && job && formData && (
        <form
          className="create-job-form"
          onSubmit={handleSubmit}
        >
          <section className="employer-content">
            <div className="employer-section-heading">
              <div>
                <h2>Job information</h2>
                <p>Manage the details of your opportunity.</p>
              </div>

              <span className="application-status">
                {getJobStatusLabel(job)}
              </span>
            </div>

            {archived && (
              <p className="create-job-error" role="status">
                This vacancy has been archived and cannot be edited.
              </p>
            )}

            <fieldset
              disabled={archived || isSubmitting}
              style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
            >
              <div className="employer-form-grid">
                <label>
                  Company
                  <input value={job.company} readOnly />
                </label>

                <label>
                  Job title
                  <input
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    required
                    minLength={2}
                    maxLength={150}
                  />
                </label>

                <label>
                  Employment type
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                  >
                    {[
                      "Full-time",
                      "Part-time",
                      "Contract",
                      "Freelance",
                      "Internship",
                    ].map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Work arrangement
                  <select
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                  >
                    <option>Remote</option>
                    <option>Hybrid</option>
                    <option>On-site</option>
                  </select>
                </label>

                <label>
                  Geographic location
                  <input
                    name="geographicLocation"
                    value={formData.geographicLocation}
                    onChange={handleChange}
                    placeholder="e.g. Latin America"
                    maxLength={150}
                  />
                </label>

                <label>
                  Experience level
                  <select
                    name="experienceLevel"
                    value={formData.experienceLevel}
                    onChange={handleChange}
                  >
                    <option value="ENTRY">Entry level</option>
                    <option value="JUNIOR">Junior</option>
                    <option value="MID">Mid-level</option>
                    <option value="SENIOR">Senior</option>
                    <option value="LEAD">Lead</option>
                  </select>
                </label>

                <label>
                  Salary range
                  <input
                    name="salary"
                    value={formData.salary}
                    onChange={handleChange}
                    placeholder="e.g. $4,000 - $6,000 / month"
                    maxLength={150}
                  />
                </label>

                <label>
                  Currency
                  <input
                    name="currency"
                    value={formData.currency}
                    onChange={handleChange}
                    required
                    pattern="[A-Z]{3}"
                    maxLength={3}
                    placeholder="USD"
                  />
                </label>

                <label>
                  Application deadline (optional)
                  <input
                    type="datetime-local"
                    name="expiresAt"
                    value={formData.expiresAt}
                    onChange={handleChange}
                  />

                  <small>
                    Uses your local time. Clear the field to remove
                    the deadline.
                  </small>
                </label>

                <label>
                  Technologies
                  <input
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    placeholder="React, Node.js, PostgreSQL"
                  />
                  <small>Separate technologies with commas.</small>
                </label>
              </div>
            </fieldset>
          </section>

          <section className="employer-content">
            <div className="employer-section-heading">
              <div>
                <h2>Job description</h2>
                <p>Explain the role and what candidates can expect.</p>
              </div>
            </div>

            <fieldset
              disabled={archived || isSubmitting}
              style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
            >
              <div className="employer-form-grid">
                <label style={{ gridColumn: "1 / -1" }}>
                  Description
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={6}
                    required
                    minLength={10}
                    maxLength={15000}
                  />
                </label>

                <label style={{ gridColumn: "1 / -1" }}>
                  Responsibilities
                  <textarea
                    name="responsibilities"
                    value={formData.responsibilities}
                    onChange={handleChange}
                    rows={5}
                    placeholder="One responsibility per line"
                  />
                </label>

                <label style={{ gridColumn: "1 / -1" }}>
                  Requirements
                  <textarea
                    name="requirements"
                    value={formData.requirements}
                    onChange={handleChange}
                    rows={5}
                    maxLength={15000}
                    placeholder="One requirement per line"
                  />
                </label>
              </div>
            </fieldset>
          </section>

          {error && (
            <p className="create-job-error" role="alert">
              {error}
            </p>
          )}

          <div className="create-job-actions">
            <Link
              to="/employer/jobs"
              className="btn btn-ghost"
              onClick={handleCancel}
            >
              {archived ? "Back to jobs" : "Cancel"}
            </Link>

            {!archived && (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || !hasChanges}
              >
                {isSubmitting ? "Saving changes..." : "Save changes"}
              </button>
            )}
          </div>
        </form>
      )}
    </main>
  );
}
