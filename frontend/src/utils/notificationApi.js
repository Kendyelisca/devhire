import { apiRequest } from "./api";

export async function getNotifications(
  {
    page = 1,
    limit = 20,
    unreadOnly = false,
  } = {},
  { signal } = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    unreadOnly: String(unreadOnly),
  });

  return apiRequest(`/notifications?${params.toString()}`, {
    signal,
  });
}

export async function getUnreadNotificationCount(
  { signal } = {},
) {
  return apiRequest("/notifications/unread-count", {
    signal,
  });
}

export async function markNotificationAsRead(notificationId) {
  if (!notificationId) {
    throw new Error("Notification ID is required.");
  }

  return apiRequest(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
    },
  );
}

export async function markAllNotificationsAsRead() {
  return apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
}
