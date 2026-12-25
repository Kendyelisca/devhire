import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useMessaging } from "../context/MessagingContext";

import "./MessageButton.css";

export default function MessageButton() {
  const { user } = useAuth();
  const { unreadCount } = useMessaging();
  const location = useLocation();

  if (
    !user ||
    !["candidate", "employer"].includes(user.role)
  ) {
    return null;
  }

  const isActive = location.pathname === "/messages";

  const label = unreadCount > 0
    ? `Messages, ${unreadCount} unread`
    : "Messages";

  return (
    <Link
      to="/messages"
      className={[
        "dh-message-button",
        isActive ? "is-active" : "",
      ].filter(Boolean).join(" ")}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      title={label}
    >
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />

        <path d="M8 10h8M8 14h5" />
      </svg>

      {unreadCount > 0 && (
        <span
          className="dh-message-button-count"
          aria-hidden="true"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
