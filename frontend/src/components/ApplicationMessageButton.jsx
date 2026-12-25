import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useMessaging } from "../context/MessagingContext";

import "./ApplicationMessageButton.css";

export default function ApplicationMessageButton({
  applicationId,
  disabled = false,
  className = "",
}) {
  const { user } = useAuth();
  const { startConversation } = useMessaging();

  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestLock = useRef(false);

  const isEmployer = user?.role === "employer";

  const label = isEmployer
    ? "Message candidate"
    : "Message employer";

  async function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();

    if (
      !applicationId ||
      disabled ||
      requestLock.current
    ) {
      return;
    }

    requestLock.current = true;

    setLoading(true);
    setError("");

    try {
      const conversation =
        await startConversation(applicationId);

      if (!conversation?.id) {
        throw new Error(
          "Unable to open the conversation.",
        );
      }

      const params = new URLSearchParams({
        conversation: conversation.id,
      });

      navigate(`/messages?${params.toString()}`);
    } catch (error) {
      setError(
        error.message ||
        "Unable to start a conversation. Please try again.",
      );
    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  }

  if (
    !user ||
    !["candidate", "employer"].includes(user.role)
  ) {
    return null;
  }

  return (
    <div className="dh-application-message-action">
      <button
        type="button"
        className={[
          "dh-application-message-button",
          className,
        ].filter(Boolean).join(" ")}
        disabled={
          disabled ||
          loading ||
          !applicationId
        }
        onClick={handleClick}
        aria-busy={loading}
      >
        {loading ? (
          <span
            className="dh-application-message-spinner"
            aria-hidden="true"
          />
        ) : (
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
          </svg>
        )}

        <span>
          {loading ? "Opening conversation..." : label}
        </span>
      </button>

      {error && (
        <span
          className="dh-application-message-error"
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
}
