# Changelog

## 0.1.0 — 2026-12-03

Initial public release.

### `@dmsandhika/api-radar`

- Browser Fetch and XMLHttpRequest instrumentation with HTTP error, network error, and abort handling.
- Node.js Fetch and `node:http` / `node:https` instrumentation via the default Node export or explicit `/node` entrypoint.
- Bounded in-memory history (500 requests by default) with configurable capacity.
- Slow-request, duplicate-request, HTTP-error, and network-error detection.
- Nearest-rank P50/P95/P99 latency statistics and endpoint aggregation.
- Typed queries, lifecycle methods, and per-classification events.
- Header and query-parameter redaction before storage or events.
- No automatic request or response body capture.

### `@dmsandhika/api-radar-ui`

- Optional Lit dashboard with overview readout, duration trace, percentile ruler, request stream, detailed inspector, endpoint ledger, filters, and light/dark themes.
- Reads only the public Core API; does not patch HTTP.
- Optional body previews only for data explicitly supplied to `record()` when Core privacy options allow it.

### Known limitations

- History is in memory and does not survive reload/restart.
- Runtime interceptors never capture bodies.
- Automated browser tests currently cover Chromium only.
- APIs may change before `1.0.0`.
