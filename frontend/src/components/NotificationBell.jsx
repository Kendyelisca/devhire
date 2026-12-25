import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import "./NotificationBell.css";

export function NotificationIcon({ type }) {
  const icons = {
    APPLICATION_RECEIVED: ["application", "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"],
    APPLICATION_REVIEWING: ["review", "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"],
    APPLICATION_SHORTLISTED: ["success", "m5 12 4 4L19 6"],
    INTERVIEW_INVITATION: ["interview", "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"],
    APPLICATION_HIRED: ["success", "m5 12 4 4L19 6"],
    APPLICATION_REJECTED: ["rejected", "m6 6 12 12M18 6 6 18"],
    APPLICATION_WITHDRAWN: ["withdrawn", "M9 5 2 12l7 7M2 12h15a4 4 0 0 0 0-8"],
    NEW_MESSAGE: ["message", "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H3l2.5-5A8.5 8.5 0 1 1 21 11.5Z"],
  };

  const [variant, path] = icons[type] || [
    "system",
    "M12 8v4M12 16h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  ];

  return (
    <span className={`dh-notification-icon is-${variant}`}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

export function formatNotificationTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 60000),
  );

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date().getFullYear()
      ? { year: "numeric" }
      : {}),
  });
}

export function NotificationItem({
  notification,
  disabled,
  onClick,
}) {
  const unread = !notification.readAt;

  return (
    <button
      type="button"
      className={`dh-notification-item ${unread ? "is-unread" : ""}`}
      disabled={disabled}
      onClick={() => onClick(notification)}
    >
      <NotificationIcon type={notification.type} />

      <span className="dh-notification-copy">
        <strong>{notification.title}</strong>
        <span className="dh-notification-body">
          {notification.body}
        </span>
        <time dateTime={notification.createdAt}>
          {formatNotificationTime(notification.createdAt)}
        </time>
      </span>

      {unread && (
        <span
          className="dh-notification-dot"
          aria-label="Unread"
        />
      )}
    </button>
  );
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    notifications,
    unreadCount,
    loading,
    mutating,
    error,
    unreadOnly,
    loadNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [open, setOpen] = useState(false);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!open) return;

    panelRef.current?.focus();

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [open]);

  function toggleNotifications() {
    if (open) {
      setOpen(false);
      return;
    }

    setOpen(true);

    loadNotifications({
      page: 1,
      unreadOnly: false,
    });
  }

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

  function viewAllNotifications() {
    setOpen(false);
    navigate("/notifications");
  }

  if (!user) return null;

  return (
    <div
      className="dh-notification-bell"
      ref={containerRef}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`dh-notification-trigger ${open ? "is-active" : ""}`}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        aria-controls={open ? "dh-notification-panel" : undefined}
        onClick={toggleNotifications}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unreadCount > 0 && (
          <span className="dh-notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id="dh-notification-panel"
          ref={panelRef}
          tabIndex={-1}
          className="dh-notification-panel"
          aria-label="Notifications"
        >
          <header className="dh-notification-header">
            <div>
              <h2>Notifications</h2>
              <p>Stay updated with your activity.</p>
            </div>

            <button
              type="button"
              className="dh-notification-text-button"
              disabled={mutating || unreadCount === 0}
              onClick={markAllAsRead}
            >
              Mark all as read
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
              All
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
            className="dh-notification-list"
            aria-busy={loading || mutating}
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
              <div className="dh-notification-state" role="status">
                Loading notifications...
              </div>
            )}

            {!loading && !error && notifications.length === 0 && (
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
                    : "Your recruitment updates will appear here."}
                </p>
              </div>
            )}

            {notifications.slice(0, 6).map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                disabled={mutating}
                onClick={handleNotificationClick}
              />
            ))}
          </div>

          <footer className="dh-notification-footer">
            <button
              type="button"
              className="dh-notification-text-button"
              onClick={viewAllNotifications}
            >
              View all notifications
              <span aria-hidden="true"> &rarr;</span>
            </button>
          </footer>
        </section>
      )}
    </div>
  );
}
