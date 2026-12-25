import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useSocket } from "../context/SocketContext";

const IDLE_TIMEOUT = 2500;
const HEARTBEAT_INTERVAL = 1500;
const REMOTE_TIMEOUT = 6000;

export function useTypingIndicator(
  conversationId,
  participantId,
) {
  const {
    connected,
    connectionStatus,
    subscribe,
    emit,
  } = useSocket();

  const [isTyping, setIsTyping] = useState(false);

  const localTimerRef = useRef(null);
  const remoteTimerRef = useRef(null);
  const lastSentRef = useRef(0);
  const localTypingRef = useRef(false);

  const stopTyping = useCallback(() => {
    window.clearTimeout(localTimerRef.current);

    localTimerRef.current = null;
    lastSentRef.current = 0;

    if (localTypingRef.current) {
      emit("typing:stop", {
        conversationId,
      });
    }

    localTypingRef.current = false;
  }, [conversationId, emit]);

  const notifyTyping = useCallback((value) => {
    if (
      !connected ||
      !conversationId ||
      !value.trim()
    ) {
      stopTyping();
      return;
    }

    const now = Date.now();

    if (
      !localTypingRef.current ||
      now - lastSentRef.current >= HEARTBEAT_INTERVAL
    ) {
      const sent = emit("typing:start", {
        conversationId,
      });

      if (sent) {
        localTypingRef.current = true;
        lastSentRef.current = now;
      }
    }

    window.clearTimeout(localTimerRef.current);

    localTimerRef.current = window.setTimeout(
      stopTyping,
      IDLE_TIMEOUT,
    );
  }, [
    connected,
    conversationId,
    emit,
    stopTyping,
  ]);

  useEffect(() => {
    setIsTyping(false);

    if (!connected || !participantId) return;

    function matchesParticipant(payload) {
      return (
        payload?.conversationId === conversationId &&
        payload?.userId === participantId
      );
    }

    function handleStart(payload) {
      if (!matchesParticipant(payload)) return;

      window.clearTimeout(remoteTimerRef.current);

      setIsTyping(true);

      remoteTimerRef.current = window.setTimeout(
        () => setIsTyping(false),
        REMOTE_TIMEOUT,
      );
    }

    function handleStop(payload) {
      if (!matchesParticipant(payload)) return;

      window.clearTimeout(remoteTimerRef.current);

      setIsTyping(false);
    }

    const unsubscribeStart = subscribe(
      "typing:start",
      handleStart,
    );

    const unsubscribeStop = subscribe(
      "typing:stop",
      handleStop,
    );

    return () => {
      unsubscribeStart();
      unsubscribeStop();

      window.clearTimeout(remoteTimerRef.current);
    };
  }, [
    connected,
    conversationId,
    participantId,
    subscribe,
  ]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") {
        stopTyping();
      }
    }

    window.addEventListener("blur", stopTyping);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    return () => {
      stopTyping();

      window.removeEventListener("blur", stopTyping);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );
    };
  }, [stopTyping]);

  return {
    isTyping: connected && isTyping,
    connected,
    connectionStatus,
    notifyTyping,
    stopTyping,
  };
}
