import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import MessageButton from "./MessageButton";

export default function MainNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isCandidate = user?.role === "candidate";
  const isEmployer = user?.role === "employer";

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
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
  );
}
