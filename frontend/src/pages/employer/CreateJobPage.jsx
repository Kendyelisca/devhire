import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../App.css";
import { buildJobPayload, createJob } from "../../utils/jobApi";
import { useAuth } from "../../context/AuthContext";

const initialFormData = {
  role: "",
  type: "Full-time",
  location: "Remote",
  geographicLocation: "",
  salary: "",
  currency: "USD",
  experienceLevel: "JUNIOR",
  tags: "",
  description: "",
  responsibilities: "",
  requirements: "",
  expiresAt: "",
};

const fieldLabels = {
  title: "Job title",
  description: "Job description",
  requirements: "Requirements",
  responsibilities: "Responsibilities",
  tags: "Required skills",
  location: "Geographic location",
  workplaceType: "Work arrangement",
  employmentType: "Employment type",
  experienceLevel: "Experience level",
  salaryDisplay: "Salary",
  currency: "Currency",
  expiresAt: "Application deadline",
};

function getErrorMessage(error) {
  if (error.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (error.status === 403) {
    return "You do not have permission to create vacancies.";
  }

  if (Array.isArray(error.details) && error.details.length) {
    return error.details
      .map(({ field, message }) => {
        const key = field?.split(".")[0];
        const label = fieldLabels[key] || field;

        return label ? `${label}: ${message}` : message;
      })
      .join(" ");
  }

  return error.message || "Unable to create the vacancy. Please try again.";
}

export default function CreateJobPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState(initialFormData);
  const [error, setError] = useState("");
  const [submittingStatus, setSubmittingStatus] = useState(null);

  const submittingRef = useRef(false);
  const creationRequestsRef = useRef(new Map());

  const isSubmitting = submittingStatus !== null;

  const hasChanges = Object.keys(initialFormData).some(
    (key) => formData[key] !== initialFormData[key],
  );

  const handleChange = (event) => {
    if (submittingRef.current) return;

    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
  };

  const handleCancel = (event) => {
    if (submittingRef.current) {
      event.preventDefault();
      return;
    }

    if (
      hasChanges &&
      !window.confirm("Discard your unsaved vacancy information?")
    ) {
      event.preventDefault();
    }
  };

  const validateForm = (isRetry = false) => {
    const title = formData.role.trim();
    const description = formData.description.trim();

    if (title.length < 2 || title.length > 150) {
      return "Job title must contain between 2 and 150 characters.";
    }

    if (description.length < 10 || description.length > 15000) {
      return "Job description must contain between 10 and 15000 characters.";
    }

    if (formData.geographicLocation.trim().length > 150) {
      return "Geographic location cannot exceed 150 characters.";
    }

    if (formData.salary.trim().length > 150) {
      return "Salary cannot exceed 150 characters.";
    }

    if (formData.requirements.trim().length > 15000) {
      return "Requirements cannot exceed 15000 characters.";
    }

    const tags = formData.tags
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (tags.length > 30) {
      return "You can provide a maximum of 30 skills.";
    }

    if (tags.some((tag) => tag.length > 80)) {
      return "Each skill must contain no more than 80 characters.";
    }

    const responsibilities = formData.responsibilities
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    if (responsibilities.length > 100) {
      return "You can provide a maximum of 100 responsibilities.";
    }

    if (responsibilities.some((item) => item.length > 2000)) {
      return "Each responsibility must contain no more than 2000 characters.";
    }

    if (formData.expiresAt) {
      const deadline = new Date(formData.expiresAt).getTime();

      if (
        Number.isNaN(deadline) ||
        (!isRetry && deadline <= Date.now())
      ) {
        return "Application deadline must be a valid future date.";
      }
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    const status =
      event.nativeEvent.submitter?.value === "DRAFT"
        ? "DRAFT"
        : "PUBLISHED";

    setError("");

    let signature;

    try {
      signature = JSON.stringify({
        ...buildJobPayload(formData),
        status,
      });
    } catch (error) {
      setError(getErrorMessage(error));
      return;
    }

    const existingKey =
      creationRequestsRef.current.get(signature);

    const validationError = validateForm(
      Boolean(existingKey),
    );

    if (validationError) {
      setError(validationError);
      return;
    }

    submittingRef.current = true;
    setSubmittingStatus(status);

    try {
      let requestKey = existingKey;

      if (!requestKey) {
        if (
          typeof globalThis.crypto?.randomUUID !== "function"
        ) {
          throw new Error(
            "Secure job submission requires HTTPS or localhost.",
          );
        }

        requestKey = globalThis.crypto.randomUUID();

        creationRequestsRef.current.set(
          signature,
          requestKey,
        );
      }

      await createJob(
        formData,
        status,
        requestKey,
      );

    } catch (error) {
      submittingRef.current = false;
      setSubmittingStatus(null);
      setError(getErrorMessage(error));
      return;
    }

    // Creation succeeded. Keep the form locked until
    // navigation unmounts this page.
    navigate("/employer/jobs", {
      replace: true,
    });
  };

  return (
    <main className="employer-dashboard">
      <header className="employer-header">
        <div>
          <Link
            to="/"
            className="brand"
            onClick={handleCancel}
          >
            <span className="brand-icon">&lt;/&gt;</span>
            <span>
              dev<span className="brand-accent">hire</span>
            </span>
          </Link>

          <p>Employer workspace</p>
        </div>

        <Link
          to="/employer/jobs"
          className="btn btn-ghost"
          onClick={handleCancel}
        >
          &larr; Manage jobs
        </Link>
      </header>

      <section className="create-job-heading">
        <span className="section-kicker">
          EMPLOYER WORKSPACE
        </span>

        <h1>Create a new opportunity.</h1>

        <p>
          Create a detailed job listing, save it privately as a draft,
          or publish it to reach developers.
        </p>
      </section>

      <form
        className="create-job-form"
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <section className="employer-content">
          <h2>Basic information</h2>

          <p>
            Start with the essential details of the vacancy.
          </p>

          <div className="employer-form-grid">
            <label>
              Company name

              <input
                name="company"
                value={user?.company || ""}
                readOnly
              />
            </label>

            <label>
              Job title *

              <input
                name="role"
                value={formData.role}
                onChange={handleChange}
                placeholder="e.g. Senior React Developer"
                minLength={2}
                maxLength={150}
                required
                disabled={isSubmitting}
              />
            </label>

            <label>
              Employment type

              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Freelance</option>
                <option>Internship</option>
              </select>
            </label>

            <label>
              Work arrangement

              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option>Remote</option>
                <option>Hybrid</option>
                <option>On-site</option>
              </select>
            </label>

            <label>
              Geographic location (optional)

              <input
                name="geographicLocation"
                value={formData.geographicLocation}
                onChange={handleChange}
                placeholder="e.g. Latin America, Brazil, Worldwide"
                maxLength={150}
                disabled={isSubmitting}
              />

              <small>
                Specify eligible countries, regions or cities.
              </small>
            </label>

            <label>
              Experience level

              <select
                name="experienceLevel"
                value={formData.experienceLevel}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option value="ENTRY">Entry level</option>
                <option value="JUNIOR">Junior</option>
                <option value="MID">Mid-level</option>
                <option value="SENIOR">Senior</option>
                <option value="LEAD">Lead</option>
              </select>
            </label>

            <label>
              Salary (optional)

              <input
                name="salary"
                value={formData.salary}
                onChange={handleChange}
                placeholder="e.g. $3k - $5k / month"
                maxLength={150}
                disabled={isSubmitting}
              />
            </label>

            <label>
              Currency

              <select
                name="currency"
                value={formData.currency}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option value="USD">USD - US Dollar</option>
                <option value="BRL">BRL - Brazilian Real</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </label>

            <label>
              Required skills (optional)

              <input
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="React, Node.js, PostgreSQL"
                disabled={isSubmitting}
              />

              <small>
                Separate skills with commas. Maximum 30 skills.
              </small>
            </label>

            <label>
              Application deadline (optional)

              <input
                type="datetime-local"
                name="expiresAt"
                value={formData.expiresAt}
                onChange={handleChange}
                disabled={isSubmitting}
                style={{ colorScheme: "dark" }}
              />

              <small>
                Uses your local timezone. Leave empty for no deadline.
              </small>

              {formData.expiresAt && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (submittingRef.current) return;

                    setFormData((current) => ({
                      ...current,
                      expiresAt: "",
                    }));

                    setError("");
                  }}
                >
                  Remove deadline
                </button>
              )}
            </label>
          </div>
        </section>

        <section className="employer-content">
          <h2>Job description</h2>

          <p>
            Tell developers what this opportunity is about.
          </p>

          <label>
            About the role *

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the role, team and opportunity..."
              rows={5}
              minLength={10}
              maxLength={15000}
              required
              disabled={isSubmitting}
            />
          </label>

          <label>
            Responsibilities

            <textarea
              name="responsibilities"
              value={formData.responsibilities}
              onChange={handleChange}
              placeholder={
                "Build scalable applications.\nCollaborate with the engineering team."
              }
              rows={5}
              disabled={isSubmitting}
            />

            <small>
              Write one responsibility per line.
            </small>
          </label>

          <label>
            Requirements

            <textarea
              name="requirements"
              value={formData.requirements}
              onChange={handleChange}
              placeholder={
                "Experience with React.\nKnowledge of REST APIs."
              }
              rows={5}
              maxLength={15000}
              disabled={isSubmitting}
            />

            <small>
              Write one requirement per line.
            </small>
          </label>
        </section>

        <section className="employer-content">
          <h2>Publishing options</h2>

          <p>
            Save as draft to keep this opportunity private until
            you are ready to publish it.
          </p>

          <p>
            Publish job to make the opportunity available to
            developers immediately.
          </p>

          <p>
            Both options require a valid job title and description.
          </p>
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
            aria-disabled={isSubmitting}
          >
            Cancel
          </Link>

          <button
            type="submit"
            value="DRAFT"
            className="btn btn-ghost"
            disabled={isSubmitting}
            style={{
              border: "1px solid #7775ff",
              borderRadius: "9px",
              padding: "12px 18px",
              color: "#aaa8ff",
            }}
          >
            {submittingStatus === "DRAFT"
              ? "Saving draft..."
              : "Save as draft"}
          </button>

          <button
            type="submit"
            value="PUBLISHED"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {submittingStatus === "PUBLISHED"
              ? "Publishing..."
              : "Publish job \u2197"}
          </button>
        </div>
      </form>
    </main>
  );
}
