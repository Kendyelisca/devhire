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
  createConversation,
  getConversations,
  getConversation,
  getMessages,
  sendMessage,
  getUnreadMessageCount,
  markConversationAsRead,
  createClientMessageId,
} from "../utils/messagingApi";

const MessagingContext = createContext(null);

function mergeById(existing, incoming) {
  const merged = new Map();

  for (const item of [...existing, ...incoming]) {
    const previous = merged.get(item.id);

    const next = {
      ...previous,
      ...item,
    };

    if (previous?.readAt && !item.readAt) {
      next.readAt = previous.readAt;
    }

    merged.set(item.id, next);
  }

  return Array.from(merged.values());
}

function sortMessages(messages) {
  return [...messages].sort(
    (a, b) =>
      new Date(a.createdAt) - new Date(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

export function MessagingProvider({ children }) {
  const { user } = useAuth();

  const isRecruitmentUser =
    user?.role === "candidate" ||
    user?.role === "employer";

  const token = isRecruitmentUser
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  const sessionKey = user?.id && token
    ? `${user.id}:${token}`
    : "guest";

  return (
    <MessagingSession
      key={sessionKey}
      sessionToken={sessionKey === "guest" ? null : token}
    >
      {children}
    </MessagingSession>
  );
}

function MessagingSession({ children, sessionToken }) {
  const { user } = useAuth();

  const {
    subscribe,
    connected,
    connectionStatus,
    connectionVersion,
  } = useSocket();

  const realtimeRequestRef = useRef(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [conversationPagination, setConversationPagination] =
    useState(null);

  const [messagePagination, setMessagePagination] =
    useState(null);

  const [loadingConversations, setLoadingConversations] =
    useState(false);

  const [loadingMessages, setLoadingMessages] =
    useState(false);

  const [sending, setSending] = useState(false);
  const [failedMessage, setFailedMessage] = useState(null);

  const [conversationError, setConversationError] =
    useState("");

  const [messageError, setMessageError] = useState("");
  const [sendError, setSendError] = useState("");

  const mountedRef = useRef(false);
  const activeIdRef = useRef(null);

  const conversationRequestRef = useRef(null);
  const messageRequestRef = useRef(null);
  const countRequestRef = useRef(null);

  const sendLockRef = useRef(false);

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
    countRequestRef.current = controller;

    try {
      const result = await getUnreadMessageCount({
        signal: controller.signal,
      });

      if (
        isCurrentSession() &&
        !controller.signal.aborted
      ) {
        setUnreadCount(result.unreadCount);
      }
    } catch {
      // Preserve the last known count on network failure.
    }
  }, [isCurrentSession]);

  const loadConversations = useCallback(async ({
    page = 1,
    append = false,
  } = {}) => {
    if (!isCurrentSession()) return false;

    conversationRequestRef.current?.abort();

    const controller = new AbortController();
    conversationRequestRef.current = controller;

    setLoadingConversations(true);
    setConversationError("");

    try {
      const result = await getConversations(
        { page, limit: 20 },
        { signal: controller.signal },
      );

      if (
        !isCurrentSession() ||
        controller.signal.aborted
      ) {
        return false;
      }

      setConversations((previous) =>
        append
          ? mergeById(previous, result.conversations)
          : result.conversations,
      );

      setConversationPagination(result.pagination);

      return true;
    } catch (error) {
      if (
        isCurrentSession() &&
        !controller.signal.aborted
      ) {
        setConversationError(
          error.message || "Unable to load conversations.",
        );
      }

      return false;
    } finally {
      if (
        isCurrentSession() &&
        conversationRequestRef.current === controller
      ) {
        setLoadingConversations(false);
      }
    }
  }, [isCurrentSession]);

  const loadMoreConversations = useCallback(() => {
    if (
      loadingConversations ||
      !conversationPagination?.hasNextPage
    ) {
      return;
    }

    return loadConversations({
      page: conversationPagination.page + 1,
      append: true,
    });
  }, [
    loadingConversations,
    conversationPagination,
    loadConversations,
  ]);

  const readConversation = useCallback(async (id) => {
    if (!isCurrentSession()) return false;

    try {
      await markConversationAsRead(id);

      if (!isCurrentSession()) return false;

      await Promise.all([
        refreshUnreadCount(),
        loadConversations(),
      ]);

      return true;
    } catch {
      return false;
    }
  }, [
    isCurrentSession,
    refreshUnreadCount,
    loadConversations,
  ]);

  const openConversation = useCallback(async (id) => {
    if (!isCurrentSession() || !id) return false;

    messageRequestRef.current?.abort();

    const controller = new AbortController();
    messageRequestRef.current = controller;

    realtimeRequestRef.current?.abort();

    activeIdRef.current = id;

    setActiveConversation(null);
    setMessages([]);
    setMessagePagination(null);
    setLoadingMessages(true);
    setMessageError("");
    setSendError("");

    try {
      const [details, history] = await Promise.all([
        getConversation(id, {
          signal: controller.signal,
        }),
        getMessages(
          id,
          { page: 1, limit: 30 },
          { signal: controller.signal },
        ),
      ]);

      if (
        !isCurrentSession() ||
        controller.signal.aborted ||
        activeIdRef.current !== id
      ) {
        return false;
      }

      setActiveConversation(details.conversation);
      setMessages((previous) =>
        sortMessages(
          mergeById(history.messages, previous),
        ),
      );
      setMessagePagination(history.pagination);

      await readConversation(id);

      return true;
    } catch (error) {
      if (
        isCurrentSession() &&
        !controller.signal.aborted &&
        activeIdRef.current === id
      ) {
        setMessageError(
          error.message || "Unable to open conversation.",
        );
      }

      return false;
    } finally {
      if (
        isCurrentSession() &&
        messageRequestRef.current === controller
      ) {
        setLoadingMessages(false);
      }
    }
  }, [isCurrentSession, readConversation]);

  const closeConversation = useCallback(() => {
    messageRequestRef.current?.abort();

    realtimeRequestRef.current?.abort();

    activeIdRef.current = null;

    setActiveConversation(null);
    setMessages([]);
    setMessagePagination(null);
    setLoadingMessages(false);
    setMessageError("");
    setSendError("");
  }, []);

  const loadMoreMessages = useCallback(async () => {
    const id = activeIdRef.current;

    if (
      !isCurrentSession() ||
      !id ||
      loadingMessages ||
      !messagePagination?.hasNextPage
    ) {
      return false;
    }

    messageRequestRef.current?.abort();

    const controller = new AbortController();
    messageRequestRef.current = controller;

    setLoadingMessages(true);
    setMessageError("");

    try {
      const result = await getMessages(
        id,
        {
          page: messagePagination.page + 1,
          limit: 30,
        },
        { signal: controller.signal },
      );

      if (
        !isCurrentSession() ||
        controller.signal.aborted ||
        activeIdRef.current !== id
      ) {
        return false;
      }

      setMessages((previous) =>
        sortMessages(
          mergeById(previous, result.messages),
        ),
      );

      setMessagePagination(result.pagination);

      return true;
    } catch (error) {
      if (
        isCurrentSession() &&
        !controller.signal.aborted
      ) {
        setMessageError(
          error.message || "Unable to load older messages.",
        );
      }

      return false;
    } finally {
      if (
        isCurrentSession() &&
        messageRequestRef.current === controller
      ) {
        setLoadingMessages(false);
      }
    }
  }, [
    isCurrentSession,
    loadingMessages,
    messagePagination,
  ]);

  const startConversation = useCallback(async (
    applicationId,
  ) => {
    if (!isCurrentSession()) return null;

    const result = await createConversation(applicationId);

    if (!isCurrentSession()) return null;

    await loadConversations();

    return result.conversation;
  }, [isCurrentSession, loadConversations]);

  const deliverMessage = useCallback(async (pending) => {
    if (
      !isCurrentSession() ||
      sendLockRef.current ||
      activeIdRef.current !== pending.conversationId
    ) {
      return false;
    }

    sendLockRef.current = true;

    setSending(true);
    setSendError("");

    try {
      const result = await sendMessage(
        pending.conversationId,
        {
          body: pending.body,
          clientMessageId: pending.clientMessageId,
        },
      );

      if (!isCurrentSession()) return false;

      if (
        activeIdRef.current === pending.conversationId
      ) {
        setMessages((previous) =>
          sortMessages(
            mergeById(previous, [result.message]),
          ),
        );
      }

      setFailedMessage(null);

      await loadConversations();

      return true;
    } catch (error) {
      if (isCurrentSession()) {
        setFailedMessage(pending);
        setSendError(
          error.message || "Message delivery failed.",
        );
      }

      return false;
    } finally {
      sendLockRef.current = false;

      if (isCurrentSession()) {
        setSending(false);
      }
    }
  }, [isCurrentSession, loadConversations]);

  const sendText = useCallback(async (body) => {
    const id = activeIdRef.current;
    const text = typeof body === "string"
      ? body.trim()
      : "";

    if (
      !id ||
      !text ||
      text.length > 5000 ||
      failedMessage
    ) {
      return false;
    }

    return deliverMessage({
      conversationId: id,
      body: text,
      clientMessageId: createClientMessageId(),
    });
  }, [deliverMessage, failedMessage]);

  const retryFailedMessage = useCallback(() => {
    if (
      !failedMessage ||
      failedMessage.conversationId !== activeIdRef.current
    ) {
      return false;
    }

    return deliverMessage(failedMessage);
  }, [failedMessage, deliverMessage]);

  const discardFailedMessage = useCallback(() => {
    if (sendLockRef.current) return;

    setFailedMessage(null);
    setSendError("");
  }, []);

  useLayoutEffect(() => {
    mountedRef.current = true;

    if (!sessionToken) {
      return () => {
        mountedRef.current = false;
      };
    }

    refreshUnreadCount();

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        refreshUnreadCount();
      }
    }

    const timer = window.setInterval(
      refreshWhenVisible,
      30000,
    );

    window.addEventListener(
      "focus",
      refreshWhenVisible,
    );

    document.addEventListener(
      "visibilitychange",
      refreshWhenVisible,
    );

    return () => {
      mountedRef.current = false;

      window.clearInterval(timer);

      window.removeEventListener(
        "focus",
        refreshWhenVisible,
      );

      document.removeEventListener(
        "visibilitychange",
        refreshWhenVisible,
      );

      conversationRequestRef.current?.abort();
      messageRequestRef.current?.abort();
      countRequestRef.current?.abort();
    };
  }, [sessionToken, refreshUnreadCount]);

  const recoveryMessagesRef = useRef([]);

  useLayoutEffect(() => {
    recoveryMessagesRef.current = messages;
  }, [messages]);

  // Synchronize the active conversation without clearing its UI.
  const [synchronizationState, setSynchronizationState] =
    useState({
      conversationId: null,
      status: "idle",
    });

  const synchronizeActiveConversation = useCallback(async () => {
    const id = activeIdRef.current;

    if (!id || !isCurrentSession()) return;

    realtimeRequestRef.current?.abort();

    const controller = new AbortController();
    realtimeRequestRef.current = controller;

    setSynchronizationState({
      conversationId: id,
      status: "synchronizing",
    });

    let recoveryStatus = "idle";

    try {
      const MAX_RECOVERY_PAGES = 5;
      const RECOVERY_PAGE_SIZE = 50;

      const knownIds = new Set(
        recoveryMessagesRef.current
          .filter((message) =>
            message.conversationId === id
          )
          .map((message) => message.id),
      );

      const [details, history] = await Promise.all([
        getConversation(id, {
          signal: controller.signal,
        }),

        getMessages(
          id,
          {
            page: 1,
            limit: RECOVERY_PAGE_SIZE,
          },
          { signal: controller.signal },
        ),
      ]);

      let recoveredMessages = [...history.messages];
      let currentPage = history;
      let page = 1;

      while (
        knownIds.size > 0 &&
        currentPage.pagination?.hasNextPage &&
        page < MAX_RECOVERY_PAGES &&
        !controller.signal.aborted &&
        isCurrentSession() &&
        activeIdRef.current === id &&
        !currentPage.messages.some(
          (message) => knownIds.has(message.id),
        )
      ) {
        page += 1;

        currentPage = await getMessages(
          id,
          {
            page,
            limit: RECOVERY_PAGE_SIZE,
          },
          { signal: controller.signal },
        );

        recoveredMessages = mergeById(
          recoveredMessages,
          currentPage.messages,
        );
      }

      if (
        !isCurrentSession() ||
        controller.signal.aborted ||
        activeIdRef.current !== id
      ) {
        return;
      }

      setActiveConversation(details.conversation);

      setMessages((previous) =>
        sortMessages(
          mergeById(previous, recoveredMessages),
        ),
      );

      const recoveryIncomplete =
        knownIds.size > 0 &&
        currentPage.pagination?.hasNextPage &&
        !recoveredMessages.some(
          (message) => knownIds.has(message.id),
        );

      recoveryStatus = recoveryIncomplete
        ? "failed"
        : "completed";

      if (
        !recoveryIncomplete &&
        document.visibilityState === "visible"
      ) {
        await readConversation(id);
      }
    } catch {
      if (!controller.signal.aborted) {
        recoveryStatus = "failed";
      }

      // Keep existing messages during temporary failures.
    } finally {
      if (realtimeRequestRef.current === controller) {
        realtimeRequestRef.current = null;

        if (
          isCurrentSession() &&
          activeIdRef.current === id
        ) {
          setSynchronizationState({
            conversationId: id,
            status: controller.signal.aborted
              ? "idle"
              : recoveryStatus,
          });
        }
      }
    }
  }, [isCurrentSession, readConversation]);

  useEffect(() => {
    if (!sessionToken) return;

    let refreshTimer = null;

    function handleMessageCreated(payload) {
      if (!isCurrentSession()) return;

      const message = payload?.message;
      const conversationId = payload?.conversationId;

      if (
        !message?.id ||
        !conversationId ||
        message.conversationId !== conversationId
      ) {
        return;
      }

      if (activeIdRef.current === conversationId) {
        setMessages((previous) =>
          sortMessages(
            mergeById(previous, [message]),
          ),
        );
      }

      window.clearTimeout(refreshTimer);

      refreshTimer = window.setTimeout(() => {
        if (!isCurrentSession()) return;

        if (
          activeIdRef.current === conversationId &&
          document.visibilityState === "visible"
        ) {
          void synchronizeActiveConversation();
        } else {
          void refreshUnreadCount();
          void loadConversations();
        }
      }, 200);
    }

    const unsubscribe = subscribe(
      "message:created",
      handleMessageCreated,
    );

    return () => {
      unsubscribe();
      window.clearTimeout(refreshTimer);
    };
  }, [
    sessionToken,
    subscribe,
    isCurrentSession,
    synchronizeActiveConversation,
    refreshUnreadCount,
    loadConversations,
  ]);

  // Apply persistent read receipts without reopening the chat.
  useEffect(() => {
    if (!sessionToken) return;

    function handleMessageRead(payload) {
      if (!isCurrentSession()) return;

      const conversationId = payload?.conversationId;

      if (
        !conversationId ||
        !Array.isArray(payload?.messages)
      ) {
        return;
      }

      const receipts = new Map(
        payload.messages
          .filter((message) =>
            message?.id && message?.readAt
          )
          .map((message) => [
            message.id,
            message.readAt,
          ]),
      );

      if (activeIdRef.current === conversationId) {
        setMessages((previous) =>
          previous.map((message) => {
            const readAt = receipts.get(message.id);

            if (!readAt || message.readAt) {
              return message;
            }

            return {
              ...message,
              readAt,
            };
          }),
        );
      }

      setConversations((previous) =>
        previous.map((conversation) => {
          if (
            conversation.id !== conversationId ||
            !conversation.lastMessage
          ) {
            return conversation;
          }

          const readAt = receipts.get(
            conversation.lastMessage.id,
          );

          if (
            !readAt ||
            conversation.lastMessage.readAt
          ) {
            return conversation;
          }

          return {
            ...conversation,

            lastMessage: {
              ...conversation.lastMessage,
              readAt,
            },
          };
        }),
      );

      if (payload.readerId === user?.id) {
        void refreshUnreadCount();
        void loadConversations();
      }
    }

    return subscribe(
      "message:read",
      handleMessageRead,
    );
  }, [
    sessionToken,
    user?.id,
    subscribe,
    isCurrentSession,
    refreshUnreadCount,
    loadConversations,
  ]);

  // Recover when the browser regains network access or focus.
  useEffect(() => {
    if (!sessionToken) return;

    let timer = null;
    let lastRecoveryAt = 0;

    function handleMessagingRecovery() {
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
          sendLockRef.current ||
          messageRequestRef.current ||
          realtimeRequestRef.current ||
          conversationRequestRef.current
        ) {
          return;
        }

        const now = Date.now();

        if (now - lastRecoveryAt < 2000) return;

        lastRecoveryAt = now;

        if (activeIdRef.current) {
          void synchronizeActiveConversation();
        } else {
          void refreshUnreadCount();
          void loadConversations();
        }
      }, 300);
    }

    function pollDisconnectedSession() {
      if (!connected) {
        handleMessagingRecovery();
      }
    }

    const interval = window.setInterval(
      pollDisconnectedSession,
      15000,
    );

    window.addEventListener(
      "online",
      handleMessagingRecovery,
    );

    window.addEventListener(
      "focus",
      handleMessagingRecovery,
    );

    document.addEventListener(
      "visibilitychange",
      handleMessagingRecovery,
    );

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);

      window.removeEventListener(
        "online",
        handleMessagingRecovery,
      );

      window.removeEventListener(
        "focus",
        handleMessagingRecovery,
      );

      document.removeEventListener(
        "visibilitychange",
        handleMessagingRecovery,
      );
    };
  }, [
    sessionToken,
    connected,
    isCurrentSession,
    refreshUnreadCount,
    loadConversations,
    synchronizeActiveConversation,
  ]);

  // Recover missed events after connecting or reconnecting.
  useEffect(() => {
    if (
      !sessionToken ||
      !connected ||
      !connectionVersion ||
      !isCurrentSession()
    ) {
      return;
    }

    void refreshUnreadCount();
    void loadConversations();
    void synchronizeActiveConversation();
  }, [
    sessionToken,
    connected,
    connectionVersion,
    isCurrentSession,
    refreshUnreadCount,
    loadConversations,
    synchronizeActiveConversation,
  ]);

  useEffect(() => {
    return () => {
      realtimeRequestRef.current?.abort();
    };
  }, []);

  return (
    <MessagingContext.Provider
      value={{
        connected,
        connectionStatus,
        synchronizing:
          Boolean(activeConversation?.id) &&
          synchronizationState.conversationId ===
            activeConversation?.id &&
          synchronizationState.status === "synchronizing",
        synchronizationFailed:
          Boolean(activeConversation?.id) &&
          synchronizationState.conversationId ===
            activeConversation?.id &&
          synchronizationState.status === "failed",
        conversations,
        activeConversation,
        messages,
        unreadCount,
        conversationPagination,
        messagePagination,
        loadingConversations,
        loadingMessages,
        sending,
        failedMessage,
        conversationError,
        messageError,
        sendError,
        loadConversations,
        loadMoreConversations,
        openConversation,
        closeConversation,
        loadMoreMessages,
        startConversation,
        sendText,
        retryFailedMessage,
        discardFailedMessage,
        readConversation,
        refreshUnreadCount,
      }}
    >
      {children}
    </MessagingContext.Provider>
  );
}

export function useMessaging() {
  const context = useContext(MessagingContext);

  if (!context) {
    throw new Error(
      "useMessaging must be used within MessagingProvider.",
    );
  }

  return context;
}
