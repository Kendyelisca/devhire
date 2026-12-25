import { useMessaging } from "../context/MessagingContext";
import { useSocket } from "../context/SocketContext";
import { useNetworkStatus } from "../hooks/useNetworkStatus";

import "./ConnectionStatus.css";

export default function ConnectionStatus() {
  const {
    synchronizing,
    synchronizationFailed,
  } = useMessaging();

  const { connected, connectionStatus } = useSocket();

  const online = useNetworkStatus();

  let status = "unavailable";
  let label = "Live connection unavailable";

  if (connectionStatus === "unauthorized") {
    status = "expired";
    label = "Session expired";
  } else if (!online) {
    status = "offline";
    label = "You're offline";
  } else if (connectionStatus === "reconnecting") {
    status = "reconnecting";
    label = "Reconnecting...";
  } else if (connectionStatus === "connecting") {
    status = "connecting";
    label = "Connecting...";
  } else if (connected && synchronizing) {
    status = "synchronizing";
    label = "Synchronizing messages...";
  } else if (connected && synchronizationFailed) {
    status = "unavailable";
    label = "Synchronization unavailable";
  } else if (connected) {
    status = "connected";
    label = "Live connection";
  }

  const animated = [
    "connecting",
    "reconnecting",
    "synchronizing",
  ].includes(status);

  return (
    <span
      className={`dh-connection-status is-${status}`}
      role="status"
      aria-live="polite"
      title="Your connection and message synchronization status"
    >
      <span
        className={[
          "dh-connection-status-indicator",
          animated ? "is-animated" : "",
        ].filter(Boolean).join(" ")}
        aria-hidden="true"
      />

      <span>{label}</span>
    </span>
  );
}
