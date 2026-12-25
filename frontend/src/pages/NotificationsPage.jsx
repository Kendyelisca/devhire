import { useEffect } from "react";
import { Link, Navigate } from "react-router-dom";

import MainNavbar from "../components/MainNavbar";

import {
  NotificationIcon,
  NotificationItem,
} from "../components/NotificationBell";

import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";

import "./NotificationsPage.css";

export default function NotificationsPage() {
  const { user } = useAuth();

  const {
    notifications,
    unreadCount,
    pagination,
    loading,
    mutating,
    error,
    unreadOnly,
    loadNotifications,
    loadMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  useEffect(() => {
    if (user?.id) {
      loadNotifications({
        page: 1,
        unreadOnly: false,
      });
    }
  }, [user?.id, loadNotifications]);

  function changeFilter(value) {
    loadNotifications({
      page: 1,
      unreadOnly: value,
    });
  }

  async function handleNotificationClick(notification) {
    if (!notification.readAt) {
      await markAsRead(notification.id);
    }
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isEmployer = user.role === "employer";

  const busy = loading || mutating;

  const total = !unreadOnly && pagination
    ? pagination.total
    : null;

  const readCount = total === null
    ? null
    : Math.max(0, total - unreadCount);

  return (
    <div className="dh-notifications-page">
      <MainNavbar />

      <main className="dh-notifications-main">
        <Link
          className="dh-notifications-back"
          to={isEmployer ? "/employer" : "/applications"}
        >
          &larr; {isEmployer ? "Dashboard" : "My applications"}
        </Link>

        <section className="dh-notifications-heading">
          <div>
            <span className="dh-notifications-kicker">
              YOUR WORKSPACE
            </span>

            <h1>Notifications.</h1>

            <p>
              Stay connected to your recruitment activity
              and important updates.
            </p>
          </div>

          <button
            type="button"
            className="dh-notifications-refresh"
            disabled={busy}
            onClick={() => changeFilter(unreadOnly)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 7v5h-5M4 17v-5h5" />
              <path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1" />
            </svg>

            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </section>

        <section
          className="dh-notifications-stats"
          aria-label="Notification summary"
        >
          <article className="dh-notifications-stat">
            <NotificationIcon type="SYSTEM" />
            <span>Total notifications</span>
            <strong>{total ?? "\u2014"}</strong>
          </article>

          <article className="dh-notifications-stat">
            <NotificationIcon type="NEW_MESSAGE" />
            <span>Unread notifications</span>
            <strong>{unreadCount}</strong>
          </article>

          <article className="dh-notifications-stat">
            <NotificationIcon type="APPLICATION_SHORTLISTED" />
            <span>Read notifications</span>
            <strong>{readCount ?? "\u2014"}</strong>
          </article>
        </section>

        <section className="dh-notifications-card">
          <header className="dh-notifications-card-header">
            <div>
              <h2>Activity</h2>
              <p>Your latest recruitment updates.</p>
            </div>

            <button
              type="button"
              className="dh-notification-text-button"
              disabled={busy || unreadCount === 0}
              onClick={markAllAsRead}
            >
              {mutating ? "Updating..." : "Mark all as read"}
            </button>
          </header>

          <div
            className="dh-notification-filters"
            aria-label="Filter notifications"
          >
            <button
              type="button"
              className={!unreadOnly ? "is-selected" : ""}
              aria-pressed={!unreadOnly}
              disabled={mutating}
              onClick={() => changeFilter(false)}
            >
              All notifications
            </button>

            <button
              type="button"
              className={unreadOnly ? "is-selected" : ""}
              aria-pressed={unreadOnly}
              disabled={mutating}
              onClick={() => changeFilter(true)}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div
            className="dh-notifications-page-list"
            aria-busy={busy}
          >
            {error && (
              <div className="dh-notification-state" role="alert">
                <p>{error}</p>

                <button
                  type="button"
                  className="dh-notification-text-button"
                  disabled={mutating}
                  onClick={() => changeFilter(unreadOnly)}
                >
                  Try again
                </button>
              </div>
            )}

            {loading && notifications.length === 0 && (
              <div
                className="dh-notifications-skeletons"
                role="status"
                aria-label="Loading notifications"
              >
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="dh-notifications-skeleton"
                    aria-hidden="true"
                  >
                    <span />
                    <div>
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!busy && !error && notifications.length === 0 && (
              <div className="dh-notification-state">
                <NotificationIcon type="SYSTEM" />

                <strong>
                  {unreadOnly
                    ? "You're all caught up!"
                    : "No notifications yet"}
                </strong>

                <p>
                  {unreadOnly
                    ? "You have no unread notifications."
                    : "Important updates will appear here."}
                </p>

                {unreadOnly && (
                  <button
                    type="button"
                    className="dh-notification-text-button"
                    onClick={() => changeFilter(false)}
                  >
                    View all notifications
                  </button>
                )}
              </div>
            )}

            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                disabled={mutating}
                onClick={handleNotificationClick}
              />
            ))}
          </div>

          {pagination && (
            <footer className="dh-notifications-pagination">
              <span>
                Showing {notifications.length} of{" "}
                {pagination.total} notifications
              </span>

              {pagination.hasNextPage && (
                <button
                  type="button"
                  className="dh-notifications-refresh"
                  disabled={busy}
                  onClick={loadMore}
                >
                  {loading ? "Loading..." : "Load more"}
                </button>
              )}
            </footer>
          )}
        </section>

        <p className="dh-notifications-note">
          Notifications are private to your DevHire account.
        </p>
      </main>
    </div>
  );
}
