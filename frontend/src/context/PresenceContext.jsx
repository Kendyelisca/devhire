import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSocket } from "./SocketContext";
import { useMessaging } from "./MessagingContext";

const PresenceContext = createContext(null);

const BATCH_SIZE = 50;
const REQUEST_DELAY = 1100;
const REFRESH_INTERVAL = 30000;

const UNKNOWN_PRESENCE = Object.freeze({
  status: "unknown",
  lastSeenAt: null,
});

const VALID_STATUSES = new Set([
  "online",
  "offline",
  "hidden",
]);

function normalizePresence(value) {
  if (!VALID_STATUSES.has(value?.status)) {
    return UNKNOWN_PRESENCE;
  }

  return {
    status: value.status,
    lastSeenAt:
      value.status === "offline"
        ? value.lastSeenAt || null
        : null,
  };
}

export function PresenceProvider({ children }) {
  const {
    connected,
    connectionVersion,
    subscribe,
    request,
  } = useSocket();

  const {
    conversations,
    activeConversation,
  } = useMessaging();

  const [presence, setPresence] = useState({});
  const [refreshingPresence, setRefreshingPresence] =
    useState(false);

  const revisionsRef = useRef(new Map());

  const participantKey = useMemo(() => {
    const ids = new Set();

    for (const conversation of conversations) {
      if (conversation.participant?.id) {
        ids.add(conversation.participant.id);
      }
    }

    if (activeConversation?.participant?.id) {
      ids.add(activeConversation.participant.id);
    }

    return [...ids].sort().join(",");
  }, [conversations, activeConversation]);

  const participantIds = useMemo(
    () =>
      participantKey
        ? participantKey.split(",")
        : [],
    [participantKey],
  );

  useEffect(() => {
    if (!connected) {
      setPresence({});
      revisionsRef.current.clear();
      return;
    }

    const allowed = new Set(participantIds);

    const unsubscribe = subscribe(
      "presence:changed",
      (payload) => {
        const userId = payload?.userId;

        if (
          !allowed.has(userId) ||
          !VALID_STATUSES.has(payload?.status)
        ) {
          return;
        }

        const revision =
          revisionsRef.current.get(userId) || 0;

        revisionsRef.current.set(
          userId,
          revision + 1,
        );

        setPresence((previous) => ({
          ...previous,
          [userId]: normalizePresence(payload),
        }));
      },
    );

    return unsubscribe;
  }, [connected, participantIds, subscribe]);

  useEffect(() => {
    let disposed = false;
    let running = false;
    let timer = null;

    const allowed = new Set(participantIds);

    setPresence((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(
          ([id]) => connected && allowed.has(id),
        ),
      ),
    );

    if (!connected || !participantIds.length) {
      setRefreshingPresence(false);
      return;
    }

    async function refreshPresence() {
      if (disposed || running) return;

      running = true;
      setRefreshingPresence(true);

      try {
        for (
          let index = 0;
          index < participantIds.length;
          index += BATCH_SIZE
        ) {
          if (disposed) return;

          const userIds = participantIds.slice(
            index,
            index + BATCH_SIZE,
          );

          const revisions = new Map(
            userIds.map((id) => [
              id,
              revisionsRef.current.get(id) || 0,
            ]),
          );

          const response = await request(
            "presence:request",
            { userIds },
          );

          if (disposed) return;

          if (
            response?.success &&
            Array.isArray(response.participants)
          ) {
            const snapshots = new Map(
              response.participants
                .filter((item) =>
                  userIds.includes(item?.userId),
                )
                .map((item) => [
                  item.userId,
                  normalizePresence(item),
                ]),
            );

            setPresence((previous) => {
              const next = { ...previous };

              for (const id of userIds) {
                const currentRevision =
                  revisionsRef.current.get(id) || 0;

                if (
                  currentRevision !== revisions.get(id)
                ) {
                  continue;
                }

                next[id] =
                  snapshots.get(id) ||
                  UNKNOWN_PRESENCE;
              }

              return next;
            });
          } else {
            break;
          }

          if (
            index + BATCH_SIZE <
            participantIds.length
          ) {
            await new Promise((resolve) =>
              setTimeout(resolve, REQUEST_DELAY),
            );
          }
        }
      } catch {
        // Presence is optional. Messaging remains usable.
      } finally {
        running = false;

        if (!disposed) {
          setRefreshingPresence(false);

          timer = setTimeout(
            refreshPresence,
            REFRESH_INTERVAL,
          );
        }
      }
    }

    timer = setTimeout(
      refreshPresence,
      REQUEST_DELAY,
    );

    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [
    connected,
    connectionVersion,
    participantIds,
    request,
  ]);

  const getPresence = useCallback(
    (userId) => {
      if (!connected || !userId) {
        return UNKNOWN_PRESENCE;
      }

      return presence[userId] || UNKNOWN_PRESENCE;
    },
    [connected, presence],
  );

  const value = useMemo(
    () => ({
      getPresence,
      refreshingPresence,
    }),
    [getPresence, refreshingPresence],
  );

  return (
    <PresenceContext.Provider value={value}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence() {
  const context = useContext(PresenceContext);

  if (!context) {
    throw new Error(
      "usePresence must be used within PresenceProvider.",
    );
  }

  return context;
}
