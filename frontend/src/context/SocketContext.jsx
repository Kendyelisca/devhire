import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import {
  TOKEN_KEY,
  notifySessionExpired,
  refreshSession,
} from "../utils/api";

const SocketContext = createContext(null);

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  new URL(API_URL, window.location.origin).origin;

export function SocketProvider({ children }) {
  const { user } = useAuth();

  const isRecruitmentUser =
    user?.role === "candidate" ||
    user?.role === "employer";

  const token = isRecruitmentUser
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  const sessionKey =
    user?.id && token
      ? `${user.id}:${token}`
      : "guest";

  return (
    <SocketSession
      key={sessionKey}
      userId={user?.id}
      sessionToken={token}
    >
      {children}
    </SocketSession>
  );
}

function SocketSession({
  children,
  userId,
  sessionToken,
}) {
  const socketRef = useRef(null);

  const [socket, setSocket] = useState(null);

  const [connectionStatus, setConnectionStatus] =
    useState("disconnected");

  const [connectionError, setConnectionError] =
    useState("");

  const [connectionVersion, setConnectionVersion] =
    useState(0);

  const isCurrentSession = useCallback(() => {
    return Boolean(
      sessionToken &&
      localStorage.getItem(TOKEN_KEY) === sessionToken
    );
  }, [sessionToken]);

  useEffect(() => {
    if (!userId || !sessionToken) return;

    let disposed = false;
    let recovering = false;
    let recoveryAttempted = false;

    const client = io(SOCKET_URL, {
      autoConnect: false,

      withCredentials: true,
      transports: ["websocket"],

      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5,
      timeout: 10000,
    });

    socketRef.current = client;

    function handleConnect() {
      if (disposed || !isCurrentSession()) {
        client.disconnect();
        return;
      }

      setConnectionStatus("connecting");
      setConnectionError("");
    }

    function handleReady(payload) {
      if (
        disposed ||
        !isCurrentSession() ||
        payload?.userId !== userId ||
        payload?.sessionId !== sessionToken
      ) {
        client.disconnect();
        return;
      }

      recoveryAttempted = false;
      setConnectionStatus("connected");
      setConnectionError("");

      setConnectionVersion(
        (previous) => previous + 1,
      );
    }

    function handleDisconnect(reason) {
      if (disposed) return;

      setConnectionStatus(
        client.active
          ? "reconnecting"
          : "disconnected",
      );
    }

    function expireSession() {
      if (disposed || !isCurrentSession()) return;

      client.disconnect();

      setConnectionStatus("unauthorized");
      setConnectionError(
        "Your session has expired. Please sign in again.",
      );

      notifySessionExpired(sessionToken);
    }

    async function recoverConnection() {
      if (
        disposed ||
        recovering ||
        !isCurrentSession()
      ) {
        return;
      }

      if (recoveryAttempted) {
        expireSession();
        return;
      }

      recoveryAttempted = true;
      recovering = true;

      client.disconnect();

      setConnectionStatus("reconnecting");
      setConnectionError("");

      try {
        const refreshed =
          await refreshSession(sessionToken);

        if (disposed || !isCurrentSession()) {
          return;
        }

        if (!refreshed) {
          expireSession();
          return;
        }

        client.connect();
      } catch {
        if (disposed || !isCurrentSession()) {
          return;
        }

        recoveryAttempted = false;

        setConnectionStatus("disconnected");
        setConnectionError(
          "Unable to restore the live connection.",
        );
      } finally {
        recovering = false;
      }
    }

    function handleConnectError(error) {
      if (disposed) return;

      if (!isCurrentSession()) {
        client.disconnect();
        return;
      }

      if (error.data?.code === "UNAUTHORIZED") {
        void recoverConnection();
        return;
      }

      setConnectionStatus(
        client.active
          ? "reconnecting"
          : "disconnected",
      );

      setConnectionError(
        "Real-time connection unavailable.",
      );
    }

    function handleExpired(payload) {
      if (disposed) return;

      if (payload?.code === "TOKEN_EXPIRED") {
        void recoverConnection();
        return;
      }

      expireSession();
    }

    function handleReconnectAttempt() {
      if (disposed) return;

      if (!isCurrentSession()) {
        client.disconnect();
        return;
      }

      setConnectionStatus("reconnecting");
    }

    client.on("connect", handleConnect);
    client.on("disconnect", handleDisconnect);
    client.on("connect_error", handleConnectError);
    client.on("realtime:ready", handleReady);
    client.on("auth:expired", handleExpired);

    client.io.on(
      "reconnect_attempt",
      handleReconnectAttempt,
    );

    setSocket(client);
    setConnectionStatus("connecting");

    client.connect();

    return () => {
      disposed = true;

      client.off("connect", handleConnect);
      client.off("disconnect", handleDisconnect);
      client.off("connect_error", handleConnectError);
      client.off("realtime:ready", handleReady);
      client.off("auth:expired", handleExpired);

      client.io.off(
        "reconnect_attempt",
        handleReconnectAttempt,
      );

      client.disconnect();

      if (socketRef.current === client) {
        socketRef.current = null;
      }
    };
  }, [
    userId,
    sessionToken,
    isCurrentSession,
  ]);

  const subscribe = useCallback(
    (event, handler) => {
      if (
        !socket ||
        typeof handler !== "function"
      ) {
        return () => {};
      }

      const guardedHandler = (...args) => {
        if (isCurrentSession()) {
          handler(...args);
        }
      };

      socket.on(event, guardedHandler);

      return () => {
        socket.off(event, guardedHandler);
      };
    },
    [socket, isCurrentSession],
  );

  const emit = useCallback(
    (event, payload) => {
      const client = socketRef.current;

      if (
        !client?.connected ||
        connectionStatus !== "connected" ||
        !isCurrentSession()
      ) {
        return false;
      }

      client.emit(event, payload);

      return true;
    },
    [connectionStatus, isCurrentSession],
  );

  const request = useCallback(
    async (event, payload, timeout = 5000) => {
      const client = socketRef.current;

      if (
        !client?.connected ||
        connectionStatus !== "connected" ||
        !isCurrentSession()
      ) {
        throw new Error("Live connection unavailable.");
      }

      const response = await client
        .timeout(timeout)
        .emitWithAck(event, payload);

      if (
        socketRef.current !== client ||
        !client.connected ||
        !isCurrentSession()
      ) {
        throw new Error("Socket session changed.");
      }

      return response;
    },
    [connectionStatus, isCurrentSession],
  );

  const reconnect = useCallback(() => {
    const client = socketRef.current;

    if (
      !client ||
      client.connected ||
      !isCurrentSession() ||
      connectionStatus === "unauthorized"
    ) {
      return false;
    }

    setConnectionError("");
    setConnectionStatus("connecting");

    client.connect();

    return true;
  }, [isCurrentSession, connectionStatus]);

  const value = useMemo(
    () => ({
      connected:
        connectionStatus === "connected",

      connectionStatus,
      connectionError,
      connectionVersion,

      subscribe,
      emit,
      request,
      reconnect,
    }),
    [
      connectionStatus,
      connectionError,
      connectionVersion,
      subscribe,
      emit,
      request,
      reconnect,
    ],
  );

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error(
      "useSocket must be used within SocketProvider.",
    );
  }

  return context;
}
