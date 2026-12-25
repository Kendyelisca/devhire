import AdminAccountControls from "./AdminAccountControls";
import { useEffect, useState } from "react";

import {
  getAdminUsers,
  getAdminUserDetails,
} from "../../utils/adminApi";

import "./AdminUsers.css";

const ROLE_LABELS = {
  ADMIN: "Administrator",
  DEVELOPER: "Developer",
  EMPLOYER: "Employer",
};

const INITIAL_FILTERS = {
  search: "",
  role: "",
  status: "",
  verification: "",
  page: 1,
};

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
}

function UserAvatar({ name }) {
  return (
    <div className="dh-users-avatar">
      {name?.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

function RoleBadge({ role }) {
  return (
    <span
      className={`dh-users-badge is-${role.toLowerCase()}`}
    >
      {ROLE_LABELS[role] || role}
    </span>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`dh-users-badge ${
        active ? "is-enabled" : "is-suspended"
      }`}
    >
      <i />
      {active ? "Enabled" : "Suspended"}
    </span>
  );
}

function UserDetails({ userId, onClose, onUserUpdated }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadDetails() {
      try {
        const data = await getAdminUserDetails(
          userId,
          { signal: controller.signal },
        );

        if (active) setUser(data);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load user details.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();

    return () => {
      active = false;
      controller.abort();
    };
  }, [userId]);

  return (
    <section
      className="dh-users-details"
      aria-labelledby="dh-user-details-title"
    >
      <div className="dh-users-details-header">
        <div>
          <span className="dh-users-kicker">
            ACCOUNT INFORMATION
          </span>

          <h2 id="dh-user-details-title">
            User details
          </h2>
        </div>

        <button
          type="button"
          className="dh-users-button"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      {loading && (
        <p role="status">Loading account information...</p>
      )}

      {error && (
        <p className="dh-users-error" role="alert">
          {error}
        </p>
      )}

      {user && (
        <>
          <div className="dh-users-profile">
            <UserAvatar name={user.name} />

            <div>
              <h3>{user.name}</h3>
              <p>{user.email}</p>
            </div>
          </div>

          <div className="dh-users-profile-badges">
            <RoleBadge role={user.role} />
            <StatusBadge active={user.isActive} />
          </div>

          <dl className="dh-users-details-grid">
            <div>
              <dt>Account ID</dt>
              <dd>{user.id}</dd>
            </div>

            <div>
              <dt>Registration date</dt>
              <dd>{formatDate(user.createdAt)}</dd>
            </div>

            <div>
              <dt>Email verification</dt>
              <dd>
                {user.emailVerifiedAt
                  ? "Verified"
                  : "Unverified"}
              </dd>
            </div>

            <div>
              <dt>Verified on</dt>
              <dd>
                {formatDate(user.emailVerifiedAt)}
              </dd>
            </div>

            {user.role === "EMPLOYER" && (
              <div>
                <dt>Company</dt>
                <dd>
                  {user.employer?.companyName ||
                    "Not provided"}
                </dd>
              </div>
            )}

            {user.role === "DEVELOPER" && (
              <>
                <div>
                  <dt>Applications</dt>
                  <dd>
                    {user._count?.applications ?? 0}
                  </dd>
                </div>

                <div>
                  <dt>Saved jobs</dt>
                  <dd>
                    {user._count?.savedJobs ?? 0}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <AdminAccountControls
            key={user.id}
            user={user}
            onUpdated={(updatedUser) => {
              setUser((current) => ({
                ...current,
                ...updatedUser,
              }));

              onUserUpdated();
            }}
          />
        </>
      )}
    </section>
  );
}

export default function AdminUsers() {
  const [filters, setFilters] = useState(
    INITIAL_FILTERS,
  );

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedUserId, setSelectedUserId] =
    useState(null);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const timer = window.setTimeout(async () => {
      try {
        const result = await getAdminUsers({
          ...filters,
          limit: 20,
          signal: controller.signal,
        });

        if (!active) return;

        setUsers(result.users);
        setPagination(result.pagination);
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to retrieve users.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, refreshKey]);

  function prepareRequest() {
    setLoading(true);
    setError("");
    setUsers([]);
    setPagination(null);
    setSelectedUserId(null);
  }

  function updateFilter(name, value) {
    prepareRequest();

    setFilters((current) => ({
      ...current,
      [name]: value,
      page: 1,
    }));
  }

  function changePage(page) {
    if (loading || page < 1) return;

    prepareRequest();

    setFilters((current) => ({
      ...current,
      page,
    }));
  }

  function resetFilters() {
    prepareRequest();
    setFilters({ ...INITIAL_FILTERS });
  }

  function refresh() {
    prepareRequest();
    setRefreshKey((value) => value + 1);
  }

  return (
    <section className="dh-admin-users">
      <div className="dh-users-toolbar">
        <div>
          <h2>Registered accounts</h2>
          <p>
            Search and inspect accounts across DevHire.
          </p>
        </div>

        <button
          type="button"
          className="dh-users-button"
          onClick={refresh}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh data"}
        </button>
      </div>

      <div className="dh-users-summary">
        <div>
          <span>Matching accounts</span>
          <strong>{pagination?.total ?? "-"}</strong>
        </div>

        <div>
          <span>Accounts on this page</span>
          <strong>{loading ? "-" : users.length}</strong>
        </div>

        <div>
          <span>Current page</span>
          <strong>
            {pagination
              ? `${pagination.page} / ${Math.max(
                  pagination.totalPages,
                  1,
                )}`
              : "-"}
          </strong>
        </div>
      </div>

      <div className="dh-users-panel">
        <div className="dh-users-filters">
          <label className="dh-users-search">
            <span>Search accounts</span>

            <input
              type="search"
              placeholder="Search name or email..."
              maxLength={120}
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
            />
          </label>

          <label>
            <span>Role</span>

            <select
              value={filters.role}
              onChange={(event) =>
                updateFilter("role", event.target.value)
              }
            >
              <option value="">All roles</option>
              <option value="DEVELOPER">Developers</option>
              <option value="EMPLOYER">Employers</option>
              <option value="ADMIN">Administrators</option>
            </select>
          </label>

          <label>
            <span>Account status</span>

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter("status", event.target.value)
              }
            >
              <option value="">All statuses</option>
              <option value="active">Enabled</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>

          <label>
            <span>Email verification</span>

            <select
              value={filters.verification}
              onChange={(event) =>
                updateFilter(
                  "verification",
                  event.target.value,
                )
              }
            >
              <option value="">All accounts</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </label>

          <button
            type="button"
            className="dh-users-button"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        {error && (
          <div className="dh-users-error" role="alert">
            {error}

            <button
              type="button"
              className="dh-users-button"
              onClick={refresh}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="dh-users-empty" role="status">
            Loading registered accounts...
          </div>
        ) : !error && users.length === 0 ? (
          <div className="dh-users-empty">
            <h3>No accounts found.</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : !error ? (
          <div className="dh-users-table-wrapper">
            <table className="dh-users-table">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Email</th>
                  <th scope="col">Registered</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="dh-users-identity">
                        <UserAvatar name={user.name} />

                        <div>
                          <strong>{user.name}</strong>
                          <small>{user.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <RoleBadge role={user.role} />
                    </td>

                    <td>
                      <StatusBadge active={user.isActive} />
                    </td>

                    <td>
                      <span
                        className={
                          user.emailVerifiedAt
                            ? "dh-users-verified"
                            : "dh-users-unverified"
                        }
                      >
                        {user.emailVerifiedAt
                          ? "Verified"
                          : "Unverified"}
                      </span>
                    </td>

                    <td>
                      {formatDate(user.createdAt)}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="dh-users-view"
                        aria-label={`View details for ${user.name}`}
                        onClick={() =>
                          setSelectedUserId(user.id)
                        }
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {pagination && !error && (
          <div className="dh-users-pagination">
            <span>
              {pagination.total} matching account
              {pagination.total === 1 ? "" : "s"}
            </span>

            <div>
              <button
                type="button"
                className="dh-users-button"
                disabled={
                  loading || !pagination.hasPreviousPage
                }
                onClick={() =>
                  changePage(pagination.page - 1)
                }
              >
                Previous
              </button>

              <span>
                {pagination.page} /{" "}
                {Math.max(pagination.totalPages, 1)}
              </span>

              <button
                type="button"
                className="dh-users-button"
                disabled={
                  loading ||
                  !pagination.hasNextPage ||
                  pagination.page >= 10000
                }
                onClick={() =>
                  changePage(pagination.page + 1)
                }
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedUserId && (
        <UserDetails
          key={selectedUserId}
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onUserUpdated={() => {
            setLoading(true);
            setError("");
            setUsers([]);
            setPagination(null);

            setFilters((current) => ({
              ...current,
              page: 1,
            }));

            setRefreshKey((value) => value + 1);
          }}
        />
      )}
    </section>
  );
}
