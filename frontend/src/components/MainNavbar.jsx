import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import MessageButton from "./MessageButton";
import EmailVerification from "./EmailVerification";

export default function MainNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isCandidate = user?.role === "candidate";
  const isEmployer = user?.role === "employer";

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <>
    <header className="navbar">
      <Link
        className="brand"
        to="/"
        aria-label="DevHire home"
      >
        <span className="brand-icon">&lt;/&gt;</span>
        <span>
          dev<span className="brand-accent">hire</span>
        </span>
      </Link>

      <nav className="nav-links" aria-label="Main navigation">
        {!user && (
          <>
            <Link to="/jobs">Find jobs</Link>
            <a href="/#how-it-works">How it works</a>
            <a href="/#companies">For companies</a>
          </>
        )}

        {isCandidate && (
          <>
            <Link to="/jobs">Find jobs</Link>
            <Link to="/saved-jobs">Saved jobs</Link>
            <Link to="/applications">My applications</Link>
            <Link to="/my-reports">My reports</Link>
          </>
        )}

        {isEmployer && (
          <>
            <Link to="/employer">Dashboard</Link>
            <Link to="/employer/jobs">Manage jobs</Link>
            <Link to="/employer/profile">Company profile</Link>
            <Link to="/employer/applications">
              Applications
            </Link>
          </>
        )}
      </nav>

      <div className="nav-actions">
        {user && <MessageButton />}
        {user && <NotificationBell />}

        {(isCandidate || isEmployer) && (
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `dh-navbar-settings ${isActive ? "is-active" : ""}`
            }
            aria-label="Account settings"
            title="Settings"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.09a2 2 0 0 1 1 1.73v.5a2 2 0 0 1-1 1.74l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.73v-.5a2 2 0 0 1 1-1.74l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </NavLink>
        )}
        {!user ? (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate("/login")}
            >
              Log in
            </button>

            <button
              type="button"
              className="btn btn-primary nav-cta"
              onClick={() => navigate("/register")}
            >
              Get started <span aria-hidden="true">{"\u2197"}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleLogout}
            >
              Log out
            </button>

            {isCandidate && (
              <button
                type="button"
                className="btn btn-primary nav-cta"
                onClick={() => navigate("/profile")}
              >
                My profile <span aria-hidden="true">{"\u2197"}</span>
              </button>
            )}

            {isEmployer && (
              <button
                type="button"
                className="btn btn-primary nav-cta"
                onClick={() => navigate("/employer/jobs/new")}
              >
                Post a job <span aria-hidden="true">{"\u2197"}</span>
              </button>
            )}
          </>
        )}
      </div>
    </header>

    {(isCandidate || isEmployer) &&
      location.pathname.replace(/\/+$/, "") !== "/settings" && (
        <EmailVerification variant="banner" />
      )}
    </>
  );
}
