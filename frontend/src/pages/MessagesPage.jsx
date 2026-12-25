import { useEffect } from "react";

import {
  Link,
  Navigate,
  useSearchParams,
} from "react-router-dom";

import MainNavbar from "../components/MainNavbar";
import ConversationSidebar from "../components/ConversationSidebar";
import ChatWindow from "../components/ChatWindow";

import { useAuth } from "../context/AuthContext";
import { useMessaging } from "../context/MessagingContext";

import "./MessagesPage.css";

export default function MessagesPage() {
  const { user } = useAuth();

  const {
    unreadCount,
    activeConversation,
    loadingConversations,
    loadingMessages,
    sending,
    failedMessage,
    loadConversations,
    openConversation,
    closeConversation,
    discardFailedMessage,
  } = useMessaging();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const selectedId =
    searchParams.get("conversation") || null;

  const userId = user?.id;

  const isEmployer =
    user?.role === "employer";

  useEffect(() => {
    if (!userId) return;

    loadConversations();
  }, [userId, loadConversations]);

  useEffect(() => {
    if (!userId) return;

    if (selectedId) {
      openConversation(selectedId);
    } else {
      closeConversation();
    }

    return () => {
      closeConversation();
    };
  }, [
    userId,
    selectedId,
    openConversation,
    closeConversation,
  ]);

  function handleSelect(conversationId) {
    if (sending) return;

    if (conversationId === selectedId) return;

    setSearchParams({
      conversation: conversationId,
    });
  }

  function handleBack() {
    if (sending) return;

    setSearchParams({});
  }

  function handleRefresh() {
    if (sending || loadingMessages) return;

    if (selectedId) {
      openConversation(selectedId);
    } else {
      loadConversations();
    }
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (
    user.role !== "candidate" &&
    user.role !== "employer"
  ) {
    return <Navigate to="/" replace />;
  }

  const hasOtherFailure =
    failedMessage &&
    failedMessage.conversationId !== selectedId;

  return (
    <div className="dh-messages-page">
      <MainNavbar />

      <main className="dh-messages-container">
        <div className="dh-messages-topline">
          <Link
            to={isEmployer ? "/employer" : "/applications"}
            className="dh-messages-back"
          >
            <span aria-hidden="true">←</span>

            {isEmployer
              ? "Back to dashboard"
              : "Back to applications"}
          </Link>
        </div>

        <section className="dh-messages-heading">
          <div>
            <span className="dh-messages-kicker">
              YOUR WORKSPACE
            </span>

            <h1>Messages<span>.</span></h1>

            <p>
              Connect, communicate and move your
              recruitment journey forward.
            </p>
          </div>

          <div className="dh-messages-actions">
            <div className="dh-messages-unread">
              <span className="dh-messages-unread-dot" />

              <strong>{unreadCount}</strong>

              <span>
                {unreadCount === 1
                  ? "unread message"
                  : "unread messages"}
              </span>
            </div>

            <button
              type="button"
              className="dh-messages-refresh"
              onClick={() => loadConversations()}
              disabled={loadingConversations || sending}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 11a8 8 0 1 0-2 6" />
                <path d="M20 4v7h-7" />
              </svg>

              {loadingConversations
                ? "Refreshing..."
                : "Refresh inbox"}
            </button>
          </div>
        </section>

        {hasOtherFailure && (
          <div
            className="dh-messages-pending"
            role="alert"
          >
            <div>
              <strong>
                Pending message delivery
              </strong>

              <p>
                A message in another conversation
                has not been confirmed as delivered.
              </p>
            </div>

            <div className="dh-messages-pending-actions">
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  handleSelect(
                    failedMessage.conversationId,
                  )
                }
              >
                Open conversation
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={discardFailedMessage}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div
          className={[
            "dh-messages-layout",
            selectedId ? "has-selection" : "",
          ].filter(Boolean).join(" ")}
        >
          <div className="dh-messages-sidebar-panel">
            <ConversationSidebar
              selectedId={selectedId}
              onSelect={handleSelect}
              disabled={sending}
            />
          </div>

          <div className="dh-messages-chat-panel">
            {selectedId && !activeConversation && (
              <button
                type="button"
                className="dh-messages-mobile-back"
                onClick={handleBack}
                disabled={sending}
              >
                ← Back to inbox
              </button>
            )}

            <ChatWindow
              onBack={handleBack}
              onRefresh={handleRefresh}
              onRetry={handleRefresh}
            />
          </div>
        </div>

        <footer className="dh-messages-footer">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect
              x="5"
              y="10"
              width="14"
              height="11"
              rx="2"
            />

            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>

          <span>
            Conversations are linked to job applications
            and restricted to their participants.
          </span>
        </footer>
      </main>
    </div>
  );
}
