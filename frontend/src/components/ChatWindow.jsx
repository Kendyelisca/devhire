import { useTypingIndicator } from "../hooks/useTypingIndicator";
import {
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "../context/AuthContext";
import { useMessaging } from "../context/MessagingContext";
import { getConversationInitials } from "./ConversationSidebar";

import "./ChatWindow.css";

const STATUS_LABELS = {
  SUBMITTED: "Submitted",
  REVIEWING: "Under review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

function formatTime(value) {
  const date = new Date(value);

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function Icon({ name, size = 20 }) {
  const paths = {
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    back: (
      <>
        <path d="m12 19-7-7 7-7" />
        <path d="M5 12h14" />
      </>
    ),
    message: (
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
    ),
    check: <path d="m5 12 4 4L19 6" />,
    doubleCheck: (
      <>
        <path d="m2 12 4 4L16 6" />
        <path d="m12 16 10-10" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2 6" />
        <path d="M20 4v7h-7" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function MessageBubble({ message, own }) {
  return (
    <div
      className={`dh-chat-message ${own ? "is-own" : "is-received"}`}
    >
      <div className="dh-chat-bubble">
        <p>{message.body}</p>

        <div className="dh-chat-message-meta">
          <time dateTime={message.createdAt}>
            {formatTime(message.createdAt)}
          </time>

          {own && (
            <span
              className={message.readAt ? "is-read" : ""}
              title={message.readAt ? "Read" : "Sent"}
              aria-label={message.readAt ? "Read" : "Sent"}
            >
              <Icon
                name={message.readAt ? "doubleCheck" : "check"}
                size={15}
              />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ChatEmptyState({ loading, error, onRetry }) {
  return (
    <div className="dh-chat-empty">
      <div className="dh-chat-empty-icon">
        <Icon name="message" size={40} />
      </div>

      <h2>
        {loading
          ? "Opening conversation..."
          : error
            ? "Unable to open conversation"
            : "Start a conversation."}
      </h2>

      <p>
        {loading
          ? "Loading your message history."
          : error ||
            "Select a conversation from your inbox to connect with developers and employers."}
      </p>

      {error && onRetry && (
        <button
          type="button"
          className="dh-chat-secondary-button"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </div>
  );
}

function ConversationThread({
  conversation,
  onBack,
  onRefresh,
}) {
  const { user } = useAuth();

  const {
    messages,
    messagePagination,
    loadingMessages,
    messageError,
    sending,
    failedMessage,
    sendError,
    sendText,
    retryFailedMessage,
    discardFailedMessage,
    loadMoreMessages,
  } = useMessaging();

  const [draft, setDraft] = useState("");

  const {
    isTyping,
    connected,
    connectionStatus,
    notifyTyping,
    stopTyping,
  } = useTypingIndicator(
    conversation.id,
    conversation.participant?.id,
  );

  const historyRef = useRef(null);
  const prependRef = useRef(null);
  const previousLastIdRef = useRef(null);
  const submitLockRef = useRef(false);

  const participantName =
    conversation.participant?.companyName ||
    conversation.participant?.name ||
    "DevHire member";

  const status = conversation.applicationStatus;

  const currentFailure =
    failedMessage?.conversationId === conversation.id
      ? failedMessage
      : null;

  const otherFailure =
    failedMessage && !currentFailure;

  const canSend = Boolean(
    draft.trim() &&
    !sending &&
    !failedMessage &&
    !loadingMessages &&
    draft.length <= 5000,
  );

  const lastMessageId =
    messages[messages.length - 1]?.id;

  useLayoutEffect(() => {
    const container = historyRef.current;

    if (!container) return;

    if (prependRef.current) {
      const previous = prependRef.current;

      container.scrollTop =
        previous.top +
        container.scrollHeight -
        previous.height;

      prependRef.current = null;
    } else if (
      previousLastIdRef.current !== lastMessageId
    ) {
      container.scrollTop = container.scrollHeight;
    }

    previousLastIdRef.current = lastMessageId;
  }, [messages, lastMessageId]);

  async function handleLoadOlder() {
    const container = historyRef.current;

    if (!container || loadingMessages) return;

    prependRef.current = {
      top: container.scrollTop,
      height: container.scrollHeight,
    };

    const success = await loadMoreMessages();

    if (!success) {
      prependRef.current = null;
    }
  }

  async function handleSubmit(event) {
    event?.preventDefault();

    if (!canSend || submitLockRef.current) return;

    submitLockRef.current = true;

    const text = draft.trim();

    stopTyping();

    try {
      const success = await sendText(text);

      if (success) {
        setDraft((current) =>
          current.trim() === text ? "" : current,
        );
      }
    } finally {
      submitLockRef.current = false;
    }
  }

  async function handleRetry() {
    if (sending || submitLockRef.current) return;

    submitLockRef.current = true;

    try {
      const success = await retryFailedMessage();

      if (success) {
        setDraft((current) =>
          current.trim() === currentFailure.body
            ? ""
            : current,
        );
      }
    } finally {
      submitLockRef.current = false;
    }
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSubmit();
    }
  }

  return (
    <>
      <header className="dh-chat-header">
        <button
          type="button"
          className="dh-chat-icon-button dh-chat-back"
          onClick={onBack}
          disabled={sending}
          aria-label="Back to inbox"
        >
          <Icon name="back" />
        </button>

        <div className="dh-chat-avatar">
          {getConversationInitials(participantName)}
        </div>

        <div className="dh-chat-participant">
          <h2 title={participantName}>
            {participantName}
          </h2>

          <p title={conversation.job?.title}>
            {conversation.job?.title || "Job application"}
          </p>

          <span
            className={`dh-chat-connection ${connected ? "is-connected" : ""}`}
            title="Your real-time connection status"
          >
            <span className="dh-chat-connection-dot" />

            {connected
              ? "Live connection"
              : connectionStatus === "unauthorized"
                ? "Session expired"
                : connectionStatus === "connecting" ||
                    connectionStatus === "reconnecting"
                  ? "Connecting..."
                  : "Live connection unavailable"}
          </span>
        </div>

        <button
          type="button"
          className="dh-chat-icon-button"
          onClick={onRefresh}
          disabled={sending || loadingMessages}
          title="Refresh conversation"
          aria-label="Refresh conversation"
        >
          <Icon name="refresh" />
        </button>
      </header>

      <div className="dh-chat-application">
        <div>
          <span>RECRUITMENT CONVERSATION</span>

          <strong>
            {conversation.job?.companyName || "DevHire"}
          </strong>
        </div>

        <span
          className={`dh-chat-status status-${String(status || "").toLowerCase()}`}
        >
          {STATUS_LABELS[status] || "Application"}
        </span>
      </div>

      <div
        className="dh-chat-history"
        ref={historyRef}
        aria-label="Message history"
        aria-busy={loadingMessages}
      >
        {messagePagination?.hasNextPage && (
          <div className="dh-chat-load-older">
            <button
              type="button"
              className="dh-chat-secondary-button"
              onClick={handleLoadOlder}
              disabled={loadingMessages}
            >
              {loadingMessages
                ? "Loading..."
                : "Load older messages"}
            </button>
          </div>
        )}

        {messageError && (
          <div className="dh-chat-error" role="alert">
            {messageError}
          </div>
        )}

        {!messages.length && !loadingMessages && (
          <div className="dh-chat-first-message">
            <div className="dh-chat-empty-icon">
              <Icon name="message" size={30} />
            </div>

            <h3>Say hello!</h3>

            <p>
              Every great opportunity begins with a conversation.
            </p>
          </div>
        )}

        {messages.map((message, index) => {
          const previous = messages[index - 1];

          const showDate =
            !previous ||
            new Date(previous.createdAt).toDateString() !==
              new Date(message.createdAt).toDateString();

          return (
            <div
              key={message.id}
              className="dh-chat-message-group"
            >
              {showDate && (
                <div className="dh-chat-date">
                  <span>{formatDate(message.createdAt)}</span>
                </div>
              )}

              <MessageBubble
                message={message}
                own={message.senderId === user?.id}
              />
            </div>
          );
        })}
      </div>

      <div
        className="dh-chat-typing-slot"
        role="status"
        aria-live="polite"
      >
        {isTyping && (
          <div className="dh-chat-typing">
            <span
              className="dh-chat-typing-dots"
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
            </span>

            <span>{participantName} is typing...</span>
          </div>
        )}
      </div>

      {currentFailure && (
        <div className="dh-chat-failed" role="alert">
          <div>
            <strong>Message delivery not confirmed</strong>

            <p>
              {sendError || "Retry using the same message ID."}
            </p>
          </div>

          <div className="dh-chat-failed-actions">
            <button
              type="button"
              onClick={handleRetry}
              disabled={sending}
            >
              Retry
            </button>

            <button
              type="button"
              onClick={discardFailedMessage}
              disabled={sending}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {otherFailure && (
        <div className="dh-chat-failed" role="alert">
          <p>
            Resolve the pending message in your other
            conversation before sending another message.
          </p>
        </div>
      )}

      <form
        className="dh-chat-composer"
        onSubmit={handleSubmit}
      >
        <div className="dh-chat-compose-row">
          <textarea
            aria-label="Write a message"
            placeholder="Write a message..."
            value={draft}
            rows={2}
            maxLength={5000}
            disabled={sending || Boolean(failedMessage)}
            onChange={(event) => {
              const value = event.target.value;

              setDraft(value);
              notifyTyping(value);
            }}
            onBlur={stopTyping}
            onKeyDown={handleKeyDown}
          />

          <button
            type="submit"
            className="dh-chat-send"
            disabled={!canSend}
            aria-label="Send message"
            title="Send message"
          >
            <Icon name="send" size={21} />
          </button>
        </div>

        <div className="dh-chat-compose-footer">
          <span>
            {sending
              ? "Sending message..."
              : "Enter to send, Shift + Enter for a new line"}
          </span>

          <span>{draft.length}/5000</span>
        </div>
      </form>

      <div className="dh-chat-privacy">
        <Icon name="lock" size={12} />
        <span>Visible to conversation participants</span>
      </div>
    </>
  );
}

export default function ChatWindow({
  onBack,
  onRefresh,
  onRetry,
}) {
  const {
    activeConversation,
    loadingMessages,
    messageError,
  } = useMessaging();

  return (
    <section
      className="dh-chat-window"
      aria-label="Conversation"
    >
      {activeConversation ? (
        <ConversationThread
          key={activeConversation.id}
          conversation={activeConversation}
          onBack={onBack}
          onRefresh={onRefresh}
        />
      ) : (
        <ChatEmptyState
          loading={loadingMessages}
          error={messageError}
          onRetry={onRetry}
        />
      )}
    </section>
  );
}
