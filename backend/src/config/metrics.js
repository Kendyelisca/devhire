import {
  Registry,
  Counter,
  Gauge,
  Histogram,
  collectDefaultMetrics,
} from "@prometheus-io/client";

export const metricsRegistry = new Registry();

metricsRegistry.setDefaultLabels({
  service: "devhire-api",
});

collectDefaultMetrics({
  register: metricsRegistry,
  prefix: "devhire_",
});

export const httpRequestsTotal = new Counter({
  name: "devhire_http_requests_total",
  help: "Total completed HTTP requests",
  labelNames: [
    "method",
    "route_group",
    "status_code",
  ],
  registers: [metricsRegistry],
});

export const httpRequestDuration = new Histogram({
  name: "devhire_http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: [
    "method",
    "route_group",
    "status_code",
  ],
  buckets: [
    0.005,
    0.01,
    0.025,
    0.05,
    0.1,
    0.25,
    0.5,
    1,
    2.5,
    5,
    10,
    30,
  ],
  registers: [metricsRegistry],
});

export const httpRequestsInFlight = new Gauge({
  name: "devhire_http_requests_in_flight",
  help: "Current HTTP requests being processed",
  registers: [metricsRegistry],
});

export const databaseReady = new Gauge({
  name: "devhire_database_ready",
  help: "Last database readiness check result",
  registers: [metricsRegistry],
});

export const securityEventsTotal = new Counter({
  name: "devhire_security_events_total",
  help: "Total recorded security events",
  labelNames: ["event"],
  registers: [metricsRegistry],
});

export function recordHttpRequest({
  method,
  routeGroup,
  statusCode,
  durationMs,
}) {
  const labels = {
    method,
    route_group: routeGroup,
    status_code: String(statusCode),
  };

  httpRequestsTotal.inc(labels);

  httpRequestDuration.observe(
    labels,
    durationMs / 1000,
  );
}

const allowedSecurityEvents = new Set([
  "authentication_required",
  "access_denied",
  "rate_limited",
  "refresh_token_reuse",
  "origin_rejected",
  "csrf_rejected",
]);

export function recordSecurityEvent(event) {
  if (!allowedSecurityEvents.has(event)) {
    return;
  }

  securityEventsTotal.inc({ event });
}
