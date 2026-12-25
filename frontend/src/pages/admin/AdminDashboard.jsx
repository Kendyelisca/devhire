import AdminSettings from "./AdminSettings";
import AdminApplications from "./AdminApplications";
import AdminAuditLogs from "./AdminAuditLogs";
import AdminReports from "./AdminReports";
import AdminJobs from "./AdminJobs";
import AdminEmployers from "./AdminEmployers";
import AdminOverview from "./AdminOverview";
import AdminUsers from "./AdminUsers";

import { useEffect, useState } from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../utils/api";

import "./AdminDashboard.css";

const ADMIN_SECTIONS = {
  settings: {
    title: "Settings.",
    description: "Manage your administrative identity, permissions and session.",
  },
  applications: {
    title: "Applications.",
    description: "Monitor recruitment activity across the DevHire platform.",
  },
  "audit-logs": {
    title: "Audit logs.",
    description: "Monitor administrative actions and maintain platform accountability.",
  },
  reports: {
    title: "Reports.",
    description: "Investigate reported vacancies and protect the DevHire community.",
  },
  jobs: {
    title: "Jobs.",
    description: "Review vacancies and maintain recruitment integrity.",
  },

  overview: {
    title: "Overview.",
    description: "Manage and monitor the DevHire platform.",
  },

  users: {
    title: "Users.",
    description: "Manage registered accounts across DevHire.",
  },

  employers: {
    title: "Employers.",
    description: "Monitor and manage companies recruiting across DevHire.",
  },
};

export default function AdminDashboard() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const requestedSection = searchParams.get("section");

  const section = Object.hasOwn(
    ADMIN_SECTIONS,
    requestedSection,
  )
    ? requestedSection
    : "overview";

  const currentSection = ADMIN_SECTIONS[section];

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const accessConfirmed =
    admin?.id === user?.id &&
    admin?.role === "ADMIN" &&
    !loading &&
    !error;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function verifyAccess() {
      setLoading(true);
      setError("");
      setAdmin(null);

      try {
        const result = await apiRequest("/admin/me", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (
          !result.success ||
          result.user?.role !== "ADMIN" ||
          result.user?.id !== user?.id
        ) {
          throw new Error("Administrative access denied.");
        }

        if (active) setAdmin(result.user);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to verify access.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifyAccess();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, user?.id]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function changeSection(nextSection) {
    if (!accessConfirmed) return;

    if (nextSection === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ section: nextSection });
    }
  }

  return (
    <div className="dh-admin">
      <aside className="dh-admin-sidebar">
        <div className="dh-admin-brand">
          <span className="dh-admin-logo">&lt;/&gt;</span>
          <strong>dev<span>hire</span></strong>
        </div>

        <div className="dh-admin-label">
          ADMINISTRATION
        </div>

        <nav
          className="dh-admin-nav"
          aria-label="Administration"
        >
          <button
            type="button"
            className={
              section === "overview" ? "is-active" : ""
            }
            aria-current={
              section === "overview" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("overview")}
          >
            Overview
          </button>

          <button
            type="button"
            className={
              section === "users" ? "is-active" : ""
            }
            aria-current={
              section === "users" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("users")}
          >
            Users
          </button>

          <button
            type="button"
            className={
              section === "employers" ? "is-active" : ""
            }
            aria-current={
              section === "employers" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("employers")}
          >
            Employers
          </button>

          <button
            type="button"
            className={
              section === "jobs" ? "is-active" : ""
            }
            aria-current={
              section === "jobs" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("jobs")}
          >
            Jobs
          </button>

          <button
            type="button"
            className={
              section === "reports" ? "is-active" : ""
            }
            aria-current={
              section === "reports" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("reports")}
          >
            Reports
          </button>

          <button
            type="button"
            className={
              section === "audit-logs" ? "is-active" : ""
            }
            aria-current={
              section === "audit-logs" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("audit-logs")}
          >
            Audit logs
          </button>

          <button
            type="button"
            className={
              section === "applications" ? "is-active" : ""
            }
            aria-current={
              section === "applications" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("applications")}
          >
            Applications
          </button>

          <button
            type="button"
            className={section === "settings" ? "is-active" : ""}
            aria-current={
              section === "settings" ? "page" : undefined
            }
            disabled={!accessConfirmed}
            onClick={() => changeSection("settings")}
          >
            Settings
          </button>
        </nav>

        <div className="dh-admin-sidebar-footer">
          <button type="button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="dh-admin-main">
        <header className="dh-admin-header">
          <div>
            <span className="dh-admin-label">
              PLATFORM MANAGEMENT
            </span>

            <h1>{currentSection.title}</h1>

            <p>{currentSection.description}</p>
          </div>

          {accessConfirmed && (
            <div className="dh-admin-identity">
              <div className="dh-admin-avatar">
                {admin.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{admin.name}</strong>
                <small>Administrator</small>
              </div>
            </div>
          )}
        </header>

        {loading ? (
          <section className="dh-admin-panel" role="status">
            Verifying administrative access...
          </section>
        ) : error ? (
          <section className="dh-admin-panel" role="alert">
            <h2>Unable to access administration.</h2>

            <p>{error}</p>

            <button
              type="button"
              className="dh-admin-primary"
              onClick={() =>
                setReloadKey((value) => value + 1)
              }
            >
              Try again
            </button>
          </section>
        ) : accessConfirmed ? (
          section === "overview" ? (
            <>
              <section className="dh-admin-panel">
                <span className="dh-admin-secure">
                  Administrative access confirmed
                </span>

                <h2>
                  Welcome, {admin.name.split(" ")[0]}.
                </h2>

                <p>
                  Monitor platform activity and recruitment
                  statistics from your administrative workspace.
                </p>
              </section>

              <AdminOverview key={admin.id} />
            </>
          ) : section === "users" ? (
            <AdminUsers key={admin.id} />
          ) : section === "employers" ? (
            <AdminEmployers key={admin.id} />
          ) : section === "jobs" ? (
            <AdminJobs key={admin.id} />
          ) : section === "reports" ? (
            <AdminReports key={admin.id} />
          ) : section === "audit-logs" ? (
            <AdminAuditLogs key={admin.id} />
          ) : section === "applications" ? (
            <AdminApplications key={admin.id} />
          ) : section === "settings" ? (
            <AdminSettings key={admin.id} admin={admin} />
          ) : null
        ) : (
          <section className="dh-admin-panel" role="status">
            Verifying administrative access...
          </section>
        )}
      </main>
    </div>
  );
}
