import "./CandidateProfilePage.css";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getDeveloperProfile,
  updateDeveloperProfile,
  calculateProfileCompleteness,
} from "../utils/developerApi";

const emptyForm = {
  headline: "",
  bio: "",
  location: "",
  yearsExperience: "",
  skills: "",
  githubUrl: "",
  linkedinUrl: "",
  portfolioUrl: "",
};

function toForm(profile) {
  return {
    headline: profile?.headline || "",
    bio: profile?.bio || "",
    location: profile?.location || "",
    yearsExperience: profile?.yearsExperience ?? "",
    skills: (profile?.skills || []).join(", "),
    githubUrl: profile?.githubUrl || "",
    linkedinUrl: profile?.linkedinUrl || "",
    portfolioUrl: profile?.portfolioUrl || "",
  };
}

export default function CandidateProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [account, setAccount] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const data = await getDeveloperProfile();

        if (active) {
          setAccount(data);
          setProfile(data.developerProfile);
          setForm(toForm(data.developerProfile));
        }
      } catch (error) {
        if (!active) return;

        if (error.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }

        setError(error.message || "Unable to load your profile.");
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

  function validateUrl(value) {
    const trimmed = value.trim();

    if (!trimmed) return null;

    const url = new URL(trimmed);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Professional links must use HTTP or HTTPS.");
    }

    return trimmed;
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setMessage("");

    try {
      const skills = [
        ...new Set(
          form.skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean)
        ),
      ];

      if (skills.length > 50) {
        throw new Error("You can add up to 50 skills.");
      }

      if (skills.some((skill) => skill.length > 50)) {
        throw new Error("Each skill must contain at most 50 characters.");
      }

      const yearsExperience =
        form.yearsExperience === ""
          ? null
          : Number(form.yearsExperience);

      if (
        yearsExperience !== null &&
        (!Number.isInteger(yearsExperience) ||
          yearsExperience < 0 ||
          yearsExperience > 70)
      ) {
        throw new Error("Enter a valid number of years of experience.");
      }

      const payload = {
        headline: form.headline.trim() || null,
        bio: form.bio.trim() || null,
        location: form.location.trim() || null,
        yearsExperience,
        skills,
        githubUrl: validateUrl(form.githubUrl),
        linkedinUrl: validateUrl(form.linkedinUrl),
        portfolioUrl: validateUrl(form.portfolioUrl),
      };

      setSaving(true);

      const updatedProfile = await updateDeveloperProfile(payload);

      setProfile(updatedProfile);
      setForm(toForm(updatedProfile));
      setEditing(false);
      setMessage("Your professional profile has been updated.");
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        error.message || "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setForm(toForm(profile));
    setEditing(false);
    setError("");
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const completeness = calculateProfileCompleteness(profile);

  const initials = (account?.name || user?.name || "Developer")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join("");

  const professionalLinks = [
    { label: "GitHub", url: profile?.githubUrl },
    { label: "LinkedIn", url: profile?.linkedinUrl },
    { label: "Portfolio", url: profile?.portfolioUrl },
  ].filter((link) => {
    try {
      return ["http:", "https:"].includes(
        new URL(link.url).protocol
      );
    } catch {
      return false;
    }
  });

  return (
    <main className="candidate-profile-page">
      <header className="candidate-profile-nav">
        <Link to="/" className="brand">
          <span className="brand-icon">&lt;/&gt;</span>
          <span>
            dev<span className="brand-accent">hire</span>
          </span>
        </Link>

        <nav aria-label="Candidate navigation">
          <Link to="/jobs">Find jobs</Link>
          <Link to="/applications">My applications</Link>
          <Link to="/profile" aria-current="page">My profile</Link>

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
        <span className="section-kicker">
          CANDIDATE WORKSPACE
        </span>

        <h1>Build your professional identity.</h1>

        <p>
          Showcase your skills, experience and the work
          you are proud of.
        </p>
      </section>

      <section className="candidate-profile-content">
        {loading ? (
          <p role="status">Loading your profile...</p>
        ) : (
          <>
            {error && (
              <p className="create-job-error" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="candidate-profile-success" role="status">
                {message}
              </p>
            )}

            {!account || !profile ? (
              <div className="candidate-profile-panel">
                <h2>Profile unavailable</h2>
                <p>We could not retrieve your developer profile.</p>

                <button
                  className="btn btn-primary"
                  onClick={() => setRefreshKey((key) => key + 1)}
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className="candidate-profile-grid">
                <aside className="candidate-profile-panel">
                  <div className="candidate-profile-avatar">
                    {initials}
                  </div>

                  <h2>{account.name}</h2>
                  <p>{profile.headline || "Add your professional headline"}</p>
                  <p>{account.email}</p>

                  <p>{profile.location || "Location not provided"}</p>

                  <div className="candidate-profile-progress">
                    <div>
                      <strong>Profile completeness</strong>
                      <strong>{completeness}%</strong>
                    </div>

                    <progress
                      value={completeness}
                      max="100"
                      aria-label="Profile completeness"
                    />

                    <small>
                      Complete your professional information
                      to build a stronger profile.
                    </small>
                  </div>

                  <p className="candidate-profile-privacy">
                    Your profile is currently private.
                  </p>
                </aside>

                <div className="candidate-profile-panel">
                  <div className="candidate-profile-section-heading">
                    <h2>Professional information</h2>

                    {!editing && (
                      <button
                        className="btn btn-primary"
                        onClick={() => setEditing(true)}
                      >
                        Edit profile
                      </button>
                    )}
                  </div>

                  {editing ? (
                    <form
                      className="candidate-profile-form"
                      onSubmit={handleSave}
                    >
                      <label>
                        Professional headline
                        <input
                          name="headline"
                          value={form.headline}
                          onChange={handleChange}
                          maxLength={120}
                          placeholder="Full Stack Developer"
                        />
                      </label>

                      <label>
                        About me
                        <textarea
                          name="bio"
                          value={form.bio}
                          onChange={handleChange}
                          maxLength={3000}
                          rows={6}
                          placeholder="Tell us about your professional background."
                        />
                      </label>

                      <label>
                        Location
                        <input
                          name="location"
                          value={form.location}
                          onChange={handleChange}
                          maxLength={120}
                          placeholder="City, Country"
                        />
                      </label>

                      <label>
                        Years of experience
                        <input
                          type="number"
                          name="yearsExperience"
                          value={form.yearsExperience}
                          onChange={handleChange}
                          min="0"
                          max="70"
                          step="1"
                        />
                      </label>

                      <label>
                        Technical skills
                        <textarea
                          name="skills"
                          value={form.skills}
                          onChange={handleChange}
                          rows={3}
                          placeholder="React, Node.js, PostgreSQL"
                        />
                        <small>Separate each skill with a comma.</small>
                      </label>

                      {[
                        ["githubUrl", "GitHub"],
                        ["linkedinUrl", "LinkedIn"],
                        ["portfolioUrl", "Portfolio"],
                      ].map(([name, label]) => (
                        <label key={name}>
                          {label}
                          <input
                            type="url"
                            name={name}
                            value={form[name]}
                            onChange={handleChange}
                            maxLength={2048}
                            placeholder="https://..."
                          />
                        </label>
                      ))}

                      <div className="candidate-profile-actions">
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
                          disabled={saving}
                          onClick={handleCancel}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="candidate-profile-details">
                      <section>
                        <h3>About me</h3>
                        <p className="candidate-profile-bio">
                          {profile.bio || "No biography added yet."}
                        </p>
                      </section>

                      <section>
                        <h3>Experience</h3>
                        <p>
                          {profile.yearsExperience == null
                            ? "Experience not specified."
                            : `${profile.yearsExperience} ${
                                profile.yearsExperience === 1
                                  ? "year"
                                  : "years"
                              } of experience`}
                        </p>
                      </section>

                      <section>
                        <h3>Technical skills</h3>

                        <div className="job-tags">
                          {profile.skills?.length ? (
                            profile.skills.map((skill, index) => (
                              <span key={`${skill}-${index}`}>
                                {skill}
                              </span>
                            ))
                          ) : (
                            <p>No technical skills added yet.</p>
                          )}
                        </div>
                      </section>

                      <section>
                        <h3>Professional links</h3>

                        {professionalLinks.length ? (
                          professionalLinks.map((link) => (
                            <a
                              key={link.label}
                              className="candidate-profile-link"
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {link.label} {"\u2197"}
                            </a>
                          ))
                        ) : (
                          <p>No professional links added yet.</p>
                        )}
                      </section>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
