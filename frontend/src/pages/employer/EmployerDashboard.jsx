import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getEmployerJobs } from "../../utils/jobApi";
import {
  getEmployerApplications,
  APPLICATION_STATUS_LABELS,
} from "../../utils/applicationApi";
import { useAuth } from "../../context/AuthContext";
import "../../App.css";

export default function EmployerDashboard() {
  const { user } = useAuth();

  const [employerJobs, setEmployerJobs] = useState([]);
  const [employerApplications, setEmployerApplications] = useState([]);

  const [jobsLoading, setJobsLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(true);

  const [jobsError, setJobsError] = useState("");
  const [applicationsError, setApplicationsError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      setJobsLoading(true);
      setJobsError("");
      setEmployerJobs([]);

      try {
        const jobs = await getEmployerJobs();

        if (active) {
          setEmployerJobs(jobs);
        }
      } catch (error) {
        if (active) {
          setJobsError(
            error.message || "Unable to load your job listings."
          );
        }
      } finally {
        if (active) {
          setJobsLoading(false);
        }
      }
    }

    async function loadApplications() {
      setApplicationsLoading(true);
      setApplicationsError("");
      setEmployerApplications([]);

      try {
        const applications = await getEmployerApplications();

        if (active) {
          setEmployerApplications(applications);
        }
      } catch (error) {
        if (active) {
          setApplicationsError(
            error.message || "Unable to load your applications."
          );
        }
      } finally {
        if (active) {
          setApplicationsLoading(false);
        }
      }
    }

    loadJobs();
    loadApplications();

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey]);

  const activeJobsCount = employerJobs.filter(
    (job) =>
      job.status === "PUBLISHED" &&
      (!job.expiresAt ||
        new Date(job.expiresAt).getTime() > Date.now())
  ).length;

  const shortlistedCount = employerApplications.filter(
    (application) => application.status === "SHORTLISTED"
  ).length;

  const hiredCount = employerApplications.filter(
    (application) => application.status === "HIRED"
  ).length;

  const stats = [
    {
      label: "Active Jobs",
      value: jobsLoading
        ? "..."
        : jobsError
          ? "-"
          : activeJobsCount,
    },
    {
      label: "Total Applications",
      value: applicationsLoading
        ? "..."
        : applicationsError
          ? "-"
          : employerApplications.length,
    },
    {
      label: "Shortlisted",
      value: applicationsLoading
        ? "..."
        : applicationsError
          ? "-"
          : shortlistedCount,
    },
    {
      label: "Hired",
      value: applicationsLoading
        ? "..."
        : applicationsError
          ? "-"
          : hiredCount,
    },
  ];

  const recentJobs = [...employerJobs]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
    )
    .slice(0, 5);

  const recentApplications = [...employerApplications]
    .sort(
      (a, b) =>
        new Date(b.appliedAt || 0).getTime() -
        new Date(a.appliedAt || 0).getTime()
    )
    .slice(0, 5);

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

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <Link to="/employer/profile" className="btn btn-ghost">
            Company profile
          </Link>

          <Link to="/jobs" className="btn btn-ghost">
            View job board &rarr;
          </Link>
        </div>
      </header>

      <section className="employer-welcome">
        <div>
          <span className="section-kicker">
            EMPLOYER OVERVIEW
          </span>

          <h1>Welcome back, {user?.name || "Employer"}.</h1>

          <p>
            Manage your developer vacancies and discover
            talented people.
          </p>
        </div>

        <Link to="/employer/jobs/new" className="btn btn-primary">
          + Post a job
        </Link>
      </section>

      <section className="employer-stats">
        {stats.map((stat) => (
          <article className="employer-stat-card" key={stat.label}>
            <p>{stat.label}</p>
            <h2>{stat.value}</h2>
          </article>
        ))}
      </section>

      <button
        type="button"
        className="btn btn-ghost"
        disabled={jobsLoading || applicationsLoading}
        onClick={() => setRefreshKey((current) => current + 1)}
      >
        {jobsLoading || applicationsLoading
          ? "Refreshing..."
          : "Refresh dashboard"}
      </button>

      <section className="employer-content">
        <div className="employer-section-heading">
          <div>
            <h2>Your job listings</h2>
            <p>Manage your published developer opportunities.</p>
          </div>

          <Link to="/employer/jobs" className="view-all">
            Manage jobs &rarr;
          </Link>
        </div>

        {jobsError ? (
          <p className="create-job-error" role="alert">
            {jobsError}
          </p>
        ) : jobsLoading ? (
          <div className="employer-empty-state">
            <h3>Loading your job listings...</h3>
            <p>Please wait a moment.</p>
          </div>
        ) : recentJobs.length === 0 ? (
          <div className="employer-empty-state">
            <span className="empty-icon">&#8981;</span>

            <h3>No jobs posted yet</h3>

            <p>
              Start recruiting by publishing your first
              developer opportunity.
            </p>

            <Link
              to="/employer/jobs/new"
              className="btn btn-primary"
            >
              Create your first job
            </Link>
          </div>
        ) : (
          <div className="applications-list">
            {recentJobs.map((job) => (
              <article className="application-card" key={job.id}>
                <div>
                  <h2>{job.role}</h2>

                  <p className="company-name">{job.company}</p>

                  <p>
                    {job.location} &middot; {job.type}
                  </p>
                </div>

                <span className="application-status">
                  {job.status
                    ? job.status.charAt(0) +
                      job.status.slice(1).toLowerCase()
                    : "Unknown"}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="employer-content">
        <div className="employer-section-heading">
          <div>
            <h2>Recent applications</h2>
            <p>Keep track of candidates applying to your jobs.</p>
          </div>

          <Link to="/employer/applications" className="view-all">
            View applications &rarr;
          </Link>
        </div>

        {applicationsError ? (
          <p className="create-job-error" role="alert">
            {applicationsError}
          </p>
        ) : applicationsLoading ? (
          <div className="employer-empty-state">
            <h3>Loading applications...</h3>
            <p>Please wait a moment.</p>
          </div>
        ) : recentApplications.length === 0 ? (
          <div className="employer-empty-state">
            <h3>No applications yet</h3>

            <p>
              Applications received for your jobs will appear here.
            </p>
          </div>
        ) : (
          <div className="applications-list">
            {recentApplications.map((application) => (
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

                  <p>{application.email}</p>

                  <p>
                    Applied:{" "}
                    {application.appliedAt
                      ? new Date(
                          application.appliedAt
                        ).toLocaleDateString()
                      : "Unavailable"}
                  </p>
                </div>

                <span className="application-status">
                  {APPLICATION_STATUS_LABELS[application.status] ||
                    application.status ||
                    "Unknown"}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
