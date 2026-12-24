import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getEmployerProfile,
  updateEmployerProfile,
  calculateCompanyProfileCompleteness,
} from "../../utils/employerApi";
import "../CandidateProfilePage.css";
import "./EmployerProfilePage.css";

function toForm(profile) {
  return {
    companyName: profile?.companyName || "",
    description: profile?.description || "",
    website: profile?.website || "",
    location: profile?.location || "",
  };
}

function validateWebsite(value) {
  const trimmed = value.trim();

  if (!trimmed) return null;

  const url = new URL(trimmed);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Website must use HTTP or HTTPS.");
  }

  return trimmed;
}

export default function EmployerProfilePage() {
  const { user, logout, synchronizeEmployerProfile } = useAuth();
  const navigate = useNavigate();

  const [account, setAccount] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(toForm(null));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const data = await getEmployerProfile();

        if (!active) return;

        setAccount(data);
        setProfile(data.employer);
        setForm(toForm(data.employer));
      } catch (err) {
        if (!active) return;

        if (err.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }

        setError(err.message || "Unable to load company profile.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey, navigate]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setMessage("");
  }

  function handleCancel() {
    setForm(toForm(profile));
    setEditing(false);
    setError("");
    setMessage("");
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setMessage("");

    const companyName = form.companyName.trim();

    if (!companyName || companyName.length > 150) {
      setError("Enter a valid company name.");
      return;
    }

    let website;

    try {
      website = validateWebsite(form.website);
    } catch {
      setError("Enter a valid HTTP or HTTPS website URL.");
      return;
    }

    setSaving(true);

    try {
      const updated = await updateEmployerProfile({
        companyName,
        description: form.description.trim() || null,
        website,
        location: form.location.trim() || null,
      });

      synchronizeEmployerProfile(updated);
      setProfile(updated);
      setForm(toForm(updated));
      setEditing(false);
      setMessage("Your company profile has been updated.");
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(err.message || "Unable to update company profile.");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  const companyName = profile?.companyName || user?.company || "Your company";

  const initials = companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  const completeness = calculateCompanyProfileCompleteness(profile);

  let safeWebsite = null;

  try {
    safeWebsite = validateWebsite(profile?.website || "");
  } catch {
    safeWebsite = null;
  }

  return (
    <main className="candidate-profile-page employer-profile-page">
      <header className="candidate-profile-nav">
        <Link to="/" className="brand">
          <span className="brand-icon">&lt;/&gt;</span>
          <span>
            dev<span className="brand-accent">hire</span>
          </span>
        </Link>

        <nav aria-label="Employer navigation">
          <Link to="/employer">Dashboard</Link>
          <Link to="/employer/jobs">Manage jobs</Link>
          <Link to="/employer/applications">Applications</Link>
          <Link to="/employer/profile" aria-current="page">
            Company profile
          </Link>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleLogout}
          >
            Log out
          </button>
        </nav>
      </header>

      <section className="candidate-profile-heading">
        <span className="section-kicker">EMPLOYER WORKSPACE</span>

        <h1>Build your company's identity.</h1>

        <p>
          Show developers what makes your company a great place to work.
        </p>
      </section>

      {loading ? (
        <section className="employer-empty-state">
          <h3>Loading company profile...</h3>
          <p>Please wait a moment.</p>
        </section>
      ) : !profile ? (
        <section className="employer-empty-state">
          <p role="alert">{error || "Company profile unavailable."}</p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            Try again
          </button>
        </section>
      ) : (
        <div className="company-profile-grid">
          <aside className="company-profile-panel">
            <div className="company-profile-avatar">
              {initials}
            </div>

            <h2>{companyName}</h2>

            <p className="company-profile-muted">
              Employer account
            </p>

            <p className="company-profile-muted">
              {account?.email}
            </p>

            {profile.location && (
              <p className="company-profile-muted">
                {profile.location}
              </p>
            )}

            <div className="company-profile-completion">
              <div className="company-profile-row">
                <span>Profile completeness</span>
                <strong>{completeness}%</strong>
              </div>

              <div
                className="company-profile-progress"
                role="progressbar"
                aria-label="Company profile completeness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={completeness}
              >
                <div style={{ width: `${completeness}%` }} />
              </div>

              <p className="company-profile-muted">
                Complete your company information to help candidates
                learn more about your organization.
              </p>
            </div>

            <Link
              to="/employer/jobs/new"
              className="btn btn-primary"
            >
              + Post a job
            </Link>
          </aside>

          <section className="company-profile-panel">
            <div className="company-profile-row">
              <div>
                <h2>Company information</h2>
                <p className="company-profile-muted">
                  Manage your organization's professional identity.
                </p>
              </div>

              {!editing && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setEditing(true);
                    setMessage("");
                    setError("");
                  }}
                >
                  Edit profile
                </button>
              )}
            </div>

            {error && (
              <p className="company-profile-error" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="company-profile-success" role="status">
                {message}
              </p>
            )}

            {editing ? (
              <form
                className="company-profile-form"
                onSubmit={handleSave}
              >
                <label>
                  Company name
                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    maxLength={150}
                    required
                    disabled={saving}
                  />
                </label>

                <label>
                  About the company
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={3000}
                    rows={6}
                    disabled={saving}
                    placeholder="Tell candidates about your company..."
                  />
                </label>

                <label>
                  Company website
                  <input
                    type="url"
                    name="website"
                    value={form.website}
                    onChange={handleChange}
                    maxLength={2048}
                    disabled={saving}
                    placeholder="https://yourcompany.com"
                  />
                </label>

                <label>
                  Company location
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    maxLength={120}
                    disabled={saving}
                    placeholder="City, Country"
                  />
                </label>

                <div className="company-profile-actions">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="company-profile-section">
                  <h3>About the company</h3>
                  <p>
                    {profile.description ||
                      "No company description added yet."}
                  </p>
                </div>

                <div className="company-profile-section">
                  <h3>Company website</h3>

                  {safeWebsite ? (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit company website {"\u2197"}
                    </a>
                  ) : (
                    <p>No website provided.</p>
                  )}
                </div>

                <div className="company-profile-section">
                  <h3>Location</h3>
                  <p>{profile.location || "No location provided."}</p>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
