import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";
import { TOKEN_KEY } from "../utils/api";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../utils/notificationApi";

const NotificationContext = createContext(null);

const POLL_INTERVAL = 30000;
const PAGE_SIZE = 20;

export function NotificationProvider({ children }) {
  const { user } = useAuth();

  const isRecruitmentUser =
    user?.role === "candidate" ||
    user?.role === "employer";

  const token = isRecruitmentUser
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  const sessionKey =
    user?.id && token ? `${user.id}:${token}` : null;

  return (
    <NotificationSession
      key={sessionKey || "guest"}
      sessionToken={sessionKey ? token : null}
    >
      {children}
    </NotificationSession>
  );
}

function NotificationSession({ children, sessionToken }) {
  const {
    subscribe,
    connected,
    connectionVersion,
  } = useSocket();

  const pendingRealtimeRefreshRef = useRef(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const mountedRef = useRef(false);
  const listRequestRef = useRef(null);
  const countRequestRef = useRef(null);
  const mutationLockRef = useRef(false);
  const filterRef = useRef(false);
  const revisionRef = useRef(0);

  const isCurrentSession = useCallback(() => {
    return Boolean(
      mountedRef.current &&
      sessionToken &&
      localStorage.getItem(TOKEN_KEY) === sessionToken
    );
  }, [sessionToken]);

  const refreshUnreadCount = useCallback(async () => {
    if (!isCurrentSession()) return;

    countRequestRef.current?.abort();

    const controller = new AbortController();
    const revision = revisionRef.current;

    countRequestRef.current = controller;

    try {
      const data = await getUnreadNotificationCount({
        signal: controller.signal,
      });

      if (
        isCurrentSession() &&
        !controller.signal.aborted &&
        revision === revisionRef.current
      ) {
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch (err) {
      if (err.name !== "AbortError" && isCurrentSession()) {
        // Keep the last successful count during network failures.
      }
    } finally {
      if (countRequestRef.current === controller) {
        countRequestRef.current = null;
      }
    }
  }, [isCurrentSession]);

  const loadNotifications = useCallback(
    async ({
      page = 1,
      unreadOnly: onlyUnread = filterRef.current,
      append = false,
      background = false,
    } = {}) => {
      if (!isCurrentSession()) return;

      listRequestRef.current?.abort();
      countRequestRef.current?.abort();

      const controller = new AbortController();
      const revision = revisionRef.current;

      listRequestRef.current = controller;
      filterRef.current = onlyUnread;

      setUnreadOnly(onlyUnread);
      if (!background) {
        setLoading(true);
      }

      setError("");

      if (!append && !background) {
        setNotifications([]);
        setPagination(null);
      }

      try {
        const data = await getNotifications(
          {
            page,
            limit: PAGE_SIZE,
            unreadOnly: onlyUnread,
          },
          {
            signal: controller.signal,
          },
        );

        if (
          !isCurrentSession() ||
          controller.signal.aborted ||
          revision !== revisionRef.current
        ) {
          return;
        }

        const items = Array.isArray(data.notifications)
          ? data.notifications
          : [];

        setNotifications((previous) => {
          if (!append) return items;

          const merged = new Map(
            previous.map((item) => [item.id, item]),
          );

          items.forEach((item) => merged.set(item.id, item));

          return Array.from(merged.values());
        });

        setPagination(data.pagination ?? null);
        setUnreadCount(data.unreadCount ?? 0);
      } catch (err) {
        if (
          err.name !== "AbortError" &&
          isCurrentSession() &&
          !controller.signal.aborted
        ) {
          setError(err.message || "Unable to load notifications.");
        }
      } finally {
        if (
          isCurrentSession() &&
          listRequestRef.current === controller
        ) {
          setLoading(false);
          listRequestRef.current = null;
        }
      }
    },
    [isCurrentSession],
  );

  const loadMore = useCallback(() => {
    if (
      loading ||
      mutating ||
      !pagination?.hasNextPage
    ) {
      return;
    }

    return loadNotifications({
      page: pagination.page + 1,
      unreadOnly: filterRef.current,
      append: true,
    });
  }, [loading, mutating, pagination, loadNotifications]);

  const performMutation = useCallback(
    async (action) => {
      if (
        !isCurrentSession() ||
        mutationLockRef.current
      ) {
        return false;
      }

      mutationLockRef.current = true;
      revisionRef.current += 1;

      listRequestRef.current?.abort();
      countRequestRef.current?.abort();

      setMutating(true);
      setLoading(false);
      setError("");

      try {
        await action();

        if (!isCurrentSession()) return false;

        revisionRef.current += 1;

        await loadNotifications({
          page: 1,
          unreadOnly: filterRef.current,
        });

        await refreshUnreadCount();

        return true;
      } catch (err) {
        if (isCurrentSession()) {
          setError(
            err.message || "Unable to update notifications.",
          );
        }

        return false;
      } finally {
        mutationLockRef.current = false;

        if (isCurrentSession()) {
          setMutating(false);
        }
      }
    },
    [
      isCurrentSession,
      loadNotifications,
      refreshUnreadCount,
    ],
  );

  const markAsRead = useCallback(
    (notificationId) => {
      return performMutation(() =>
        markNotificationAsRead(notificationId),
      );
    },
    [performMutation],
  );

  const markAllAsRead = useCallback(() => {
    return performMutation(() =>
      markAllNotificationsAsRead(),
    );
  }, [performMutation]);

  useLayoutEffect(() => {
    mountedRef.current = true;

    if (!sessionToken) {
      return () => {
        mountedRef.current = false;
      };
    }

    refreshUnreadCount();

    function refreshWhenVisible() {
      if (
        document.visibilityState === "visible" &&
        !mutationLockRef.current
      ) {
        refreshUnreadCount();
      }
    }

    const interval = window.setInterval(
      refreshWhenVisible,
      POLL_INTERVAL,
    );

    window.addEventListener("focus", refreshWhenVisible);

    document.addEventListener(
      "visibilitychange",
      refreshWhenVisible,
    );

    return () => {
      mountedRef.current = false;

      window.clearInterval(interval);

      window.removeEventListener(
        "focus",
        refreshWhenVisible,
      );

      document.removeEventListener(
        "visibilitychange",
        refreshWhenVisible,
      );

      listRequestRef.current?.abort();
      countRequestRef.current?.abort();
    };
  }, [sessionToken, refreshUnreadCount]);

  const synchronizeNotifications = useCallback(async () => {
    if (!isCurrentSession()) return;

    if (mutationLockRef.current) {
      pendingRealtimeRefreshRef.current = true;
      return;
    }

    pendingRealtimeRefreshRef.current = false;

    await loadNotifications({
      page: 1,
      unreadOnly: filterRef.current,
      background: true,
    });
  }, [
    isCurrentSession,
    loadNotifications,
  ]);

  useEffect(() => {
    if (!sessionToken) return;

    let timer = null;

    function handleNotificationChanged() {
      if (!isCurrentSession()) return;

      pendingRealtimeRefreshRef.current = true;

      window.clearTimeout(timer);

      timer = window.setTimeout(() => {
        void synchronizeNotifications();
      }, 200);
    }

    const unsubscribe = subscribe(
      "notification:changed",
      handleNotificationChanged,
    );

    return () => {
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, [
    sessionToken,
    subscribe,
    isCurrentSession,
    synchronizeNotifications,
  ]);

  // Process events deferred during a read-status mutation.
  useEffect(() => {
    if (
      !mutating &&
      pendingRealtimeRefreshRef.current
    ) {
      void synchronizeNotifications();
    }
  }, [
    mutating,
    synchronizeNotifications,
  ]);

  // Recover notification state when connectivity returns.
  useEffect(() => {
    if (!sessionToken) return;

    let timer = null;
    let lastRecoveryAt = 0;

    function handleNotificationRecovery() {
      if (
        !isCurrentSession() ||
        !navigator.onLine ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      window.clearTimeout(timer);

      timer = window.setTimeout(() => {
        if (
          !isCurrentSession() ||
          !navigator.onLine ||
          document.visibilityState !== "visible"
        ) {
          return;
        }

        if (
          mutationLockRef.current ||
          listRequestRef.current
        ) {
          return;
        }

        const now = Date.now();

        if (now - lastRecoveryAt < 2000) return;

        lastRecoveryAt = now;

        void synchronizeNotifications();
      }, 300);
    }

    function pollDisconnectedSession() {
      if (!connected) {
        handleNotificationRecovery();
      }
    }

    const interval = window.setInterval(
      pollDisconnectedSession,
      POLL_INTERVAL,
    );

    window.addEventListener(
      "online",
      handleNotificationRecovery,
    );

    window.addEventListener(
      "focus",
      handleNotificationRecovery,
    );

    document.addEventListener(
      "visibilitychange",
      handleNotificationRecovery,
    );

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);

      window.removeEventListener(
        "online",
        handleNotificationRecovery,
      );

      window.removeEventListener(
        "focus",
        handleNotificationRecovery,
      );

      document.removeEventListener(
        "visibilitychange",
        handleNotificationRecovery,
      );
    };
  }, [
    sessionToken,
    connected,
    isCurrentSession,
    synchronizeNotifications,
  ]);

  // Recover notifications missed while disconnected.
  useEffect(() => {
    if (
      sessionToken &&
      connected &&
      connectionVersion > 0
    ) {
      void synchronizeNotifications();
    }
  }, [
    sessionToken,
    connected,
    connectionVersion,
    synchronizeNotifications,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        pagination,
        loading,
        mutating,
        error,
        unreadOnly,
        loadNotifications,
        loadMore,
        refreshUnreadCount,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider.",
    );
  }

  return context;
}
