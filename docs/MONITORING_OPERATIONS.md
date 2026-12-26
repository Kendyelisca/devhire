# DevHire Monitoring and Observability

## Overview

DevHire uses Pino for structured application logging and
@prometheus-io/client for application and process metrics.

Monitoring is designed to support troubleshooting, availability
checks, performance analysis and security event investigation.

## Structured Logging

Application logs include:

- UTC timestamps
- Log severity
- Service identification
- Runtime environment
- Process ID
- Event identification
- Server-generated request IDs
- HTTP method
- Bounded route groups
- Response status
- Request duration

Request bodies, raw URLs, query strings, authorization headers,
cookies and personal identifiers must not be logged.

Sensitive-field redaction provides defense in depth.
Never pass arbitrary request objects, credentials, raw errors
or untrusted messages directly to the logger.

## Environment Variables

LOG_LEVEL=info
METRICS_ENABLED=false
METRICS_TOKEN=

Metrics are disabled by default.

When enabled, METRICS_TOKEN must contain 64 hexadecimal
characters generated from 32 cryptographically random bytes.

Never commit monitoring credentials to source control.

## Health Endpoints

GET /api/health

Existing API and database connectivity check.

GET /api/health/live

Process liveness check. Does not depend on PostgreSQL.

GET /api/health/ready

Database readiness and graceful shutdown state.

Returns HTTP 503 when the database is unavailable or
the server is draining.

Readiness checks have a three-second response deadline.
Concurrent checks share a pending database query.
The deadline does not cancel the underlying database query.

## Metrics Endpoint

GET /api/metrics

Requires a valid Authorization Bearer token when enabled.

Disabled or unauthorized requests receive HTTP 404.

Metrics responses must not be publicly cached.

Production deployments must additionally restrict access
through private networking or reverse proxy rules and TLS.

## Application Metrics

- devhire_http_requests_total
- devhire_http_request_duration_seconds
- devhire_http_requests_in_flight
- devhire_database_ready
- devhire_security_events_total

Default Node.js process metrics include CPU consumption,
memory usage, heap statistics and event loop performance.

HTTP metric labels use bounded route groups instead of
raw request paths, user identifiers or resource identifiers.

HTTP status 499 represents an internally recorded aborted
request, not a response necessarily delivered to the client.

The database readiness gauge represents the last readiness
check result, not continuous database availability.

## Security Monitoring

HTTP 401, 403 and 429 responses are counted.

The following specific security events are recorded separately:

- Unauthorized origin rejection
- CSRF validation rejection
- Refresh token reuse detection

Refresh token reuse logs exclude user and session identifiers.
Application and real-time service errors use structured logging
with sanitized error metadata where available.

Security event counters can overlap and must not be summed
as unique attacks.

Authentication failures and access denials do not necessarily
indicate malicious activity.

## Initial Alerting Targets

These are provisional thresholds to tune using production data.

- API unavailable for two minutes
- Database readiness failing for one minute
- HTTP 5xx rate above 5 percent with sufficient traffic
- API p95 latency above one second for five minutes
- Sustained high memory usage
- Sustained high CPU consumption
- Unexpected increases in authentication failures
- Unexpected increases in rate-limited requests

Alert rules must account for request volume and normal
application behavior.

## Production Deployment Requirements

- Configure centralized log collection.
- Restrict access to application logs.
- Configure appropriate log retention.
- Configure Prometheus scraping over a protected connection.
- Configure Grafana or equivalent monitoring dashboards.
- Configure alert delivery and escalation.
- Configure external uptime monitoring.
- Evaluate external error tracking with sensitive-data filtering.
- Verify health probe behavior during database outages.
- Verify graceful shutdown and container termination.
- Review monitoring endpoint rate limits.
- Verify reverse proxy logs do not expose credentials.
- Verify log redaction using synthetic sensitive values.
- Tune alert thresholds using actual production traffic.

External monitoring services and dashboards are not yet deployed.

## Local Verification

Verified on December 26, 2026:

- API startup with structured JSON logging.
- Existing API health endpoint returned HTTP 200.
- Liveness endpoint returned HTTP 200.
- Readiness endpoint returned HTTP 200.
- PostgreSQL connectivity confirmed.
- Request correlation headers present.
- Unauthorized metrics requests blocked.
- Authorized metrics collection successful.
- HTTP request counters available.
- Request duration histograms available.
- Concurrent request gauge available.
- Database readiness gauge available.
- Process CPU metrics available.
- Git whitespace validation passed.

Comprehensive failure-mode, security and load testing remains
part of the pre-launch verification phase.
