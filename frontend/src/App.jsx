import { PresenceProvider } from "./context/PresenceContext";

import { SavedJobsProvider } from "./context/SavedJobsContext";
import { NotificationProvider } from "./context/NotificationContext";
import { SocketProvider } from "./context/SocketContext";
import { MessagingProvider } from "./context/MessagingContext";

import MainNavbar from "./components/MainNavbar";



import { lazy, Suspense, useEffect, useState } from "react";
import "./App.css";




import { searchJobs } from "./utils/jobApi";





import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  Link,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import RouteErrorBoundary from "./components/RouteErrorBoundary";



const MyReportsPage = lazy(() => import("./pages/MyReportsPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const VerifyEmailPage = lazy(() => import("./pages/auth/VerifyEmailPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const SavedJobsPage = lazy(() => import("./pages/SavedJobsPage"));
const EmployerProfilePage = lazy(() => import("./pages/employer/EmployerProfilePage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const CandidateProfilePage = lazy(() => import("./pages/CandidateProfilePage"));
const CreateJobPage = lazy(() => import("./pages/employer/CreateJobPage"));
const EditJobPage = lazy(() => import("./pages/employer/EditJobPage"));
const JobDetailsPage = lazy(() => import("./pages/JobDetailsPage"));
const EmployerApplicationsPage = lazy(() => import("./pages/employer/EmployerApplicationsPage"));
const JobsPage = lazy(() => import("./pages/JobsPage"));
const ApplyPage = lazy(() => import("./pages/ApplyPage"));
const ManageJobsPage = lazy(() => import("./pages/employer/ManageJobsPage"));
const ApplicationsPage = lazy(() => import("./pages/ApplicationsPage"));
const EmployerDashboard = lazy(() => import("./pages/employer/EmployerDashboard"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));

function PageLoader() {
  return (
    <main
      className="route-loading"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="route-loading-content">
        <span
          className="route-loading-spinner"
          aria-hidden="true"
        />

        <div className="route-loading-brand">
          <span className="brand-icon">
            &lt;/&gt;
          </span>

          <span>
            dev<span className="brand-accent">hire</span>
          </span>
        </div>

        <p>Loading your next opportunity...</p>
      </div>
    </main>
  );
}

function HomePage() {
  const [query, setQuery] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadLatestJobs() {
      setLoading(true);
      setError("");

      try {
        const result = await searchJobs(
          {
            page: 1,
            limit: 6,
            sort: "newest",
          },
          {
            signal: controller.signal,
          },
        );

        if (active) {
          setJobs(result.jobs);
        }
      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setJobs([]);
        setError(
          err.message || "Unable to load opportunities.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLatestJobs();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  function handleSearch(event) {
    event.preventDefault();

    const params = new URLSearchParams();
    const keyword = query.trim();

    if (keyword) {
      params.set("q", keyword);
    }

    navigate(
      params.size
        ? `/jobs?${params.toString()}`
        : "/jobs",
    );
  }

  return (
    <div className="app">
      <MainNavbar />

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="status-dot" />
              THE NEXT CHAPTER OF YOUR CAREER
            </div>

            <h1>
              Your skills deserve
              <br />a <span className="gradient-text">better opportunity.</span>
            </h1>

            <p className="hero-description">
              Meet the companies building the future. Discover developer jobs,
              showcase your work, and find where you belong.
            </p>

            <form className="search-bar" onSubmit={handleSearch}>
              <span className="search-icon" aria-hidden="true">
                ⌕
              </span>

              <input
                aria-label="Search jobs"
                value={query}
                maxLength={150}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                placeholder="Job title, skill, or company..."
              />

              <button className="btn btn-primary search-button" type="submit">
                Find jobs <span aria-hidden="true">→</span>
              </button>
            </form>



            <div className="popular-searches">
              <span>Popular:</span>

              <Link to="/jobs?q=React">
                React
              </Link>

              <Link to="/jobs?q=Python">
                Python
              </Link>

              <Link to="/jobs?workplaceType=REMOTE">
                Remote
              </Link>

              <Link to="/jobs?q=Full+Stack">
                Full Stack
              </Link>
            </div>
          </div>

          <div className="hero-visual" aria-label="Developer profile preview">
            <div className="visual-glow" />

            <div className="code-card">
              <div className="code-top">
                <div className="window-dots">
                  <i />
                  <i />
                  <i />
                </div>
                <span>developer.js</span>
                <span className="code-language">JS</span>
              </div>

              <pre>
                <code>
                  <span className="code-purple">const</span> developer = {"{"}
                  {"\n"} name: <span className="code-green">'Your Name'</span>,
                  {"\n"} skills: [<span className="code-green">'React'</span>,{" "}
                  <span className="code-green">'Node.js'</span>],
                  {"\n"} openToWork: <span className="code-orange">true</span>,
                  {"\n"} dreamJob:{" "}
                  <span className="code-green">'Your next big thing'</span>
                  {"\n"}
                  {"}"}
                </code>
              </pre>

              <div className="code-footer">
                <span>
                  <span className="status-dot" /> Profile ready
                </span>
                <span>devhire.app</span>
              </div>
            </div>

            <div className="floating-card profile-card">
              <div className="avatar">JD</div>

              <div className="profile-info">
                <strong>Jane Developer</strong>
                <span>Full Stack Engineer</span>

                <div className="profile-skills">
                  <span>React</span>
                  <span>Node.js</span>
                </div>
              </div>

              <span className="verified">✓</span>
            </div>

            <div className="floating-card match-card">
              <span className="match-icon">✳</span>

              <div>
                <strong>Great things start here.</strong>
                <span>Your next opportunity awaits.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip" id="companies">
          <p>BUILT FOR THE PEOPLE WHO BUILD THE FUTURE</p>

          <div className="trust-items">
            <span>⌘ Developers</span>
            <span>◈ Startups</span>
            <span>✳ Tech teams</span>
            <span>↗ Remote talent</span>
          </div>
        </section>

        <section className="jobs-section" id="jobs">
          <div className="section-heading">
            <div>
              <span className="section-kicker">OPPORTUNITIES</span>

              <h2>
                Find your next <span className="gradient-text">big move.</span>
              </h2>

              <p>
                Explore the latest opportunities published
                by employers on DevHire.
              </p>
            </div>

            <Link
              className="view-all"
              to="/jobs"

            >
              Explore opportunities <span>→</span>
            </Link>
          </div>



          <div className="job-grid">
            {loading ? (
              <p className="no-results" role="status">
                Loading the latest opportunities...
              </p>
            ) : error ? (
              <div className="no-results" role="alert">
                <p>{error}</p>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setReloadKey((value) => value + 1)
                  }
                >
                  Try again
                </button>
              </div>
            ) : jobs.length > 0 ? (
              jobs.map((job) => (
                <article
                  className="job-card"
                  key={job.id}
                  onClick={() => navigate(`/jobs/${job.id}`)}
                >
                  <div className="job-card-top">
                    <div className={`company-logo ${job.color}`}>
                      {job.initials}
                    </div>

                    <span className="job-type">{job.type}</span>
                  </div>

                  <h3>{job.role}</h3>

                  <p className="company-name">
                    {job.company} <span>·</span> {job.location}
                  </p>

                  <div className="job-tags">
                    {job.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>

                  <div className="job-card-bottom">
                    <strong>{job.salary}</strong>

                    <button
                      className="apply-button"
                      aria-label={`View ${job.role} at ${job.company}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate(`/jobs/${job.id}`);
                      }}
                    >
                      ↗
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="no-results">
                No opportunities are currently available. Check back soon.
              </p>
            )}
          </div>

          <p className="demo-note">
            Employer-published listings are not independently
            verified by DevHire.
          </p>
        </section>

        <section className="how-section" id="how-it-works">
          <span className="section-kicker">SIMPLE BY DESIGN</span>

          <h2>
            Your next move starts with{" "}
            <span className="gradient-text">three steps.</span>
          </h2>

          <div className="steps-grid">
            <article>
              <span>01</span>
              <h3>Build your profile</h3>
              <p>
                Showcase your skills, projects, and the work you're proud of.
              </p>
            </article>

            <article>
              <span>02</span>
              <h3>Discover opportunities</h3>
              <p>
                Explore roles that match your skills, goals, and preferred work
                style.
              </p>
            </article>

            <article>
              <span>03</span>
              <h3>Make your move</h3>
              <p>Connect with teams and take the next step in your career.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#home">
          <span className="brand-icon">&lt;/&gt;</span>
          <span>
            dev<span className="brand-accent">hire</span>
          </span>
        </a>

        <p>Built for developers. Designed for what's next.</p>
        <span>© 2026 DevHire · Project in development</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
        <NotificationProvider>
        <MessagingProvider>
          <PresenceProvider>
          <SavedJobsProvider>
        <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/messages" element={<MessagesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route
            path="/register"
            element={<Navigate to="/register/candidate" replace />}
          />
          <Route path="/register/:role" element={<RegisterPage />} />

          {/* Candidate-only pages */}
          <Route element={<ProtectedRoute allowedRole="candidate" />}>
            <Route path="/jobs/:id/apply" element={<ApplyPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/profile" element={<CandidateProfilePage />} />
            <Route path="/saved-jobs" element={<SavedJobsPage />} />
            <Route path="/my-reports" element={<MyReportsPage />} />
          </Route>

          {/* Employer-only pages */}
          <Route element={<ProtectedRoute allowedRole="employer" />}>
            <Route path="/employer" element={<EmployerDashboard />} />
            <Route path="/employer/profile" element={<EmployerProfilePage />} />
            <Route path="/employer/jobs/new" element={<CreateJobPage />} />
            <Route path="/employer/jobs/:id/edit" element={<EditJobPage />} />
            <Route path="/employer/jobs" element={<ManageJobsPage />} />
            <Route
              path="/employer/applications"
              element={<EmployerApplicationsPage />}
            />
          </Route>

          {/* Administrator-only pages */}
          <Route element={<ProtectedRoute allowedRole="admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
        </Suspense>
        </RouteErrorBoundary>
        </SavedJobsProvider>
          </PresenceProvider>
        </MessagingProvider>
      </NotificationProvider>
      </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
