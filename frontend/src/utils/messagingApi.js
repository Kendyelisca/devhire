import { apiRequest } from "./api";

function requireId(value, name) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${name} is required.`);
  }

  return encodeURIComponent(value);
}

function paginationQuery(page, limit) {
  return new URLSearchParams({
    page: String(page),
    limit: String(limit),
  }).toString();
}

export async function createConversation(applicationId) {
  requireId(applicationId, "Application ID");

  return apiRequest("/conversations", {
    method: "POST",
    body: JSON.stringify({ applicationId }),
  });
}

export async function getConversations(
  { page = 1, limit = 20 } = {},
  { signal } = {},
) {
  const query = paginationQuery(page, limit);

  return apiRequest(`/conversations?${query}`, {
    method: "GET",
    signal,
  });
}

export async function getConversation(
  conversationId,
  { signal } = {},
) {
  const id = requireId(conversationId, "Conversation ID");

  return apiRequest(`/conversations/${id}`, {
    method: "GET",
    signal,
  });
}

export async function getMessages(
  conversationId,
  { page = 1, limit = 30 } = {},
  { signal } = {},
) {
  const id = requireId(conversationId, "Conversation ID");
  const query = paginationQuery(page, limit);

  return apiRequest(
    `/conversations/${id}/messages?${query}`,
    {
      method: "GET",
      signal,
    },
  );
}

export async function sendMessage(
  conversationId,
  { body, clientMessageId },
) {
  const id = requireId(conversationId, "Conversation ID");

  requireId(clientMessageId, "Client message ID");

  const text = typeof body === "string"
    ? body.trim()
    : "";

  if (!text) {
    throw new Error("Please enter a message.");
  }

  if (text.length > 5000) {
    throw new Error(
      "Messages cannot exceed 5,000 characters.",
    );
  }

  return apiRequest(`/conversations/${id}/messages`, {
    method: "POST",
    body: JSON.stringify({
      body: text,
      clientMessageId,
    }),
  });
}

export async function getUnreadMessageCount(
  { signal } = {},
) {
  return apiRequest("/conversations/unread-count", {
    method: "GET",
    signal,
  });
}

export async function markConversationAsRead(
  conversationId,
) {
  const id = requireId(conversationId, "Conversation ID");

  return apiRequest(`/conversations/${id}/read`, {
    method: "PATCH",
  });
}

export function createClientMessageId() {
  return crypto.randomUUID();
}
