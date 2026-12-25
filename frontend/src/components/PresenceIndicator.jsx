import { useEffect, useState } from "react";
import { usePresence } from "../context/PresenceContext";

import "./PresenceIndicator.css";

function formatLastSeen(value, now) {
  if (!value) return "Offline";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Offline";
  }

  const minutes = Math.max(
    0,
    Math.floor((now - date.getTime()) / 60000),
  );

  if (minutes < 1) return "Last seen just now";

  if (minutes < 60) {
    return `Last seen ${minutes} ${
      minutes === 1 ? "minute" : "minutes"
    } ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `Last seen ${hours} ${
      hours === 1 ? "hour" : "hours"
    } ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `Last seen ${days} ${
      days === 1 ? "day" : "days"
    } ago`;
  }

  return `Last seen ${date.toLocaleDateString()}`;
}

export function PresenceDot({ userId }) {
  const { getPresence } = usePresence();

  const presence = getPresence(userId);

  if (presence.status !== "online") {
    return null;
  }

  return (
    <span
      className="dh-presence-dot"
      title="Online"
      aria-hidden="true"
    />
  );
}

export function PresenceLabel({
  userId,
  compact = false,
}) {
  const { getPresence } = usePresence();

  const presence = getPresence(userId);

  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (
      presence.status !== "offline" ||
      !presence.lastSeenAt
    ) {
      return;
    }

    setNow(Date.now());

    const timer = setInterval(
      () => setNow(Date.now()),
      30000,
    );

    return () => clearInterval(timer);
  }, [presence.status, presence.lastSeenAt]);

  if (
    presence.status === "hidden" ||
    presence.status === "unknown"
  ) {
    return null;
  }

  const online = presence.status === "online";

  const label = online
    ? "Online"
    : compact
      ? "Offline"
      : formatLastSeen(presence.lastSeenAt, now);

  return (
    <span
      className={[
        "dh-presence-label",
        online ? "is-online" : "is-offline",
        compact ? "is-compact" : "",
      ].filter(Boolean).join(" ")}
      title={
        online
          ? "Online"
          : formatLastSeen(presence.lastSeenAt, now)
      }
    >
      <span className="dh-presence-label-dot" />
      {label}
    </span>
  );
}
