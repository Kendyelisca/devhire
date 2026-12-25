import {
  PresenceDot,
  PresenceLabel,
} from "./PresenceIndicator";
import { useMemo, useState } from "react";
import { useMessaging } from "../context/MessagingContext";
import "./ConversationSidebar.css";

function getParticipantName(conversation) {
  return (
    conversation.participant?.companyName ||
    conversation.participant?.name ||
    "DevHire member"
  );
}

export function getConversationInitials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "DH"
  );
}

function formatConversationTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function InboxIcon() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
    </svg>
  );
}

export default function ConversationSidebar({
  selectedId,
  onSelect,
  disabled = false,
}) {
  const {
    conversations,
    unreadCount,
    conversationPagination,
    loadingConversations,
    conversationError,
    loadConversations,
    loadMoreConversations,
  } = useMessaging();

  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      if (
        unreadOnly &&
        !conversation.unreadCount
      ) {
        return false;
      }

      if (!query) return true;

      const searchable = [
        getParticipantName(conversation),
        conversation.participant?.name,
        conversation.job?.title,
        conversation.job?.companyName,
        conversation.lastMessage?.body,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [conversations, search, unreadOnly]);

  const hasFilters = Boolean(
    search.trim() || unreadOnly,
  );

  return (
    <aside
      className="dh-conversation-sidebar"
      aria-label="Conversations"
    >
      <div className="dh-inbox-header">
        <div className="dh-inbox-heading">
          <div>
            <h2>Inbox</h2>
            <p>Your recruitment conversations</p>
          </div>

          {unreadCount > 0 && (
            <span
              className="dh-inbox-total"
              aria-label={`${unreadCount} unread messages`}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </div>

        <div className="dh-inbox-search">
          <SearchIcon />

          <input
            type="search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            value={search}
            maxLength={150}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div
          className="dh-inbox-filters"
          aria-label="Conversation filters"
        >
          <button
            type="button"
            className={!unreadOnly ? "is-active" : ""}
            aria-pressed={!unreadOnly}
            onClick={() => setUnreadOnly(false)}
          >
            All messages
          </button>

          <button
            type="button"
            className={unreadOnly ? "is-active" : ""}
            aria-pressed={unreadOnly}
            onClick={() => setUnreadOnly(true)}
          >
            Unread
          </button>
        </div>
      </div>

      <div
        className="dh-conversation-list"
        aria-busy={loadingConversations}
      >
        {conversationError && (
          <div className="dh-inbox-state" role="alert">
            <p>{conversationError}</p>

            <button
              type="button"
              onClick={() => loadConversations()}
              disabled={loadingConversations}
            >
              Try again
            </button>
          </div>
        )}

        {loadingConversations &&
          conversations.length === 0 && (
            <div
              className="dh-inbox-skeletons"
              role="status"
              aria-label="Loading conversations"
            >
              {[1, 2, 3].map((item) => (
                <div
                  className="dh-inbox-skeleton"
                  key={item}
                >
                  <span />
                  <div>
                    <span />
                    <span />
                  </div>
                </div>
              ))}
            </div>
          )}

        {!loadingConversations &&
          !conversationError &&
          filteredConversations.length === 0 && (
            <div className="dh-inbox-state">
              <div className="dh-inbox-empty-icon">
                <InboxIcon />
              </div>

              <h3>
                {hasFilters
                  ? "No matching conversations"
                  : "No conversations yet"}
              </h3>

              <p>
                {hasFilters
                  ? "Try another search or filter."
                  : "Start a conversation from a job application."}
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setUnreadOnly(false);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

        {filteredConversations.map((conversation) => {
          const name = getParticipantName(conversation);

          const isSelected =
            selectedId === conversation.id;

          const isUnread =
            conversation.unreadCount > 0;

          const preview =
            conversation.lastMessage?.body ||
            "Start the conversation";

          return (
            <button
              key={conversation.id}
              type="button"
              disabled={disabled}
              aria-current={
                isSelected ? "true" : undefined
              }
              className={[
                "dh-conversation-item",
                isSelected ? "is-selected" : "",
                isUnread ? "is-unread" : "",
              ].filter(Boolean).join(" ")}
              onClick={() => onSelect(conversation.id)}
            >
              <div
                className="dh-conversation-avatar"
                aria-hidden="true"
              >
                {getConversationInitials(name)}
                <PresenceDot
                  userId={conversation.participant?.id}
                />
              </div>

              <div className="dh-conversation-info">
                <div className="dh-conversation-topline">
                  <strong title={name}>{name}</strong>

                  <time>
                    {formatConversationTime(
                      conversation.lastMessage?.createdAt ||
                      conversation.updatedAt,
                    )}
                  </time>
                </div>

                <span
                  className="dh-conversation-job"
                  title={conversation.job?.title}
                >
                  {conversation.job?.title ||
                    "Job application"}
                </span>

                <PresenceLabel
                  userId={conversation.participant?.id}
                  compact
                />

                <div className="dh-conversation-preview">
                  <span>{preview}</span>

                  {isUnread && (
                    <span
                      className="dh-conversation-unread"
                      aria-label={`${conversation.unreadCount} unread`}
                    >
                      {conversation.unreadCount > 99
                        ? "99+"
                        : conversation.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}

        {conversationPagination?.hasNextPage && (
          <div className="dh-inbox-pagination">
            <button
              type="button"
              disabled={loadingConversations}
              onClick={loadMoreConversations}
            >
              {loadingConversations
                ? "Loading..."
                : "Load more conversations"}
            </button>

            {hasFilters && (
              <small>
                Filters apply to loaded conversations.
              </small>
            )}
          </div>
        )}
      </div>

      <div className="dh-inbox-footer">
        Private recruitment conversations
      </div>
    </aside>
  );
}
