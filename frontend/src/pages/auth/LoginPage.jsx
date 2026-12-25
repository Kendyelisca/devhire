import { getWorkspacePath } from "../../utils/workspaceRoutes";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import AdminMfaVerification from "./AdminMfaVerification";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState(null);

  const requestLock = useRef(false);

  function completeLogin(loggedInUser) {
    setChallenge(null);
    setPassword("");

    navigate(
      getWorkspacePath(loggedInUser.role),
      { replace: true },
    );
  }

  function cancelVerification() {
    setChallenge(null);
    setPassword("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (requestLock.current) return;

    requestLock.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await login(email, password);

      setPassword("");

      if (result.mfaRequired === true) {
        setChallenge(result);
        return;
      }

      completeLogin(result);
    } catch (err) {
      setError(
        err.message || "Unable to sign in. Please try again.",
      );
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-brand">
        <span className="brand-icon">&lt;/&gt;</span>
        <span>
          dev<span className="brand-accent">hire</span>
        </span>
      </Link>

      {challenge ? (
        <AdminMfaVerification
          key={challenge.challengeToken}
          challenge={challenge}
          onCancel={cancelVerification}
          onComplete={completeLogin}
        />
      ) : (
        <section className="auth-card">
          <span className="section-kicker">
            WELCOME BACK
          </span>

          <h1>Sign in to your account.</h1>

          <p className="auth-description">
            Your next opportunity is waiting. Let's get you back in.
          </p>

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >
            <label htmlFor="email">
              Email address
            </label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              autoComplete="email"
              disabled={busy}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              required
            />

            <div className="auth-password-heading">
              <label htmlFor="password">
                Password
              </label>

              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              autoComplete="current-password"
              disabled={busy}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              required
            />

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={busy}
            >
              {busy ? (
                "Signing in..."
              ) : (
                <>Sign in <span>&rarr;</span></>
              )}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{" "}
            <Link to="/register">
              Create one
            </Link>
          </p>
        </section>
      )}

      <p className="auth-footer">
        Built for developers. Designed for what's next.
      </p>
    </main>
  );
}
