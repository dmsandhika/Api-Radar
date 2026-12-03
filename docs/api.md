# Public API

Core exports come from `@dmsandhika/api-radar` (or the equivalent `/node` entrypoint). The Node entrypoint registers the HTTP(S) adapter and re-exports the same Core API. The UI package exports `ApiRadarDashboard`, `defineRadarDashboard`, `RADAR_DASHBOARD_TAG`, and the `RadarDashboardSource` type; importing its entrypoint registers `<radar-dashboard>` when `customElements` is available.

## Create and manage a radar

```ts
import { createRadar, type RadarRequest } from '@dmsandhika/api-radar';

const radar = createRadar();
const unsubscribe = radar.on('request', (request: RadarRequest) => console.log(request));
radar.start();
// Later:
radar.stop(); // stop observing; stored records remain
radar.start(); // resume
unsubscribe();
radar.destroy(); // stop, clear stored records and remove listeners; cannot restart
```

`createRadar(options?: RadarOptions): Radar` uses the defaults in [configuration](configuration.md). `radar.config` is the resolved configuration and `radar.running` reports lifecycle state. `start()`, `stop()`, `clear()` and `destroy()` return `void`. Repeated start/stop/destroy calls are safe; starting after destruction throws. `clear()` empties history but does not stop capture or emit a clear event. With `enabled: false`, `start()` leaves the instance stopped.

| Method                             | Result                                                                                                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `record(input: RadarRequestInput)` | Normalize, redact, classify and store one **terminal** request while running; returns `RadarRequest`, or `null` if stopped. Useful for custom transports. |
| `getRequests()`                    | Array of retained requests, oldest first.                                                                                                                 |
| `getSlowRequests()`                | Retained requests marked slow.                                                                                                                            |
| `getErrors()`                      | Retained HTTP and network errors (not aborted requests).                                                                                                  |
| `getStats()`                       | Counts, average duration and nearest-rank P50/P95/P99 over retained requests. Empty history yields zeros.                                                 |
| `getEndpointStats()`               | Sorted aggregation by method and pathname (origin, query and fragment ignored); includes `total`, `errors`, `averageDuration`, `p50`, `p95`, `p99`.       |
| `on(event, handler)`               | Subscribe and return an unsubscribe function.                                                                                                             |
| `off(event, handler)`              | Remove that handler.                                                                                                                                      |

`record()` requires `method`, `url`, and `startedAt` (epoch milliseconds). Optional input includes `id`, `status`, `endedAt`, `duration`, `type`, `aborted`, `requestSize`, `responseSize`, `requestHeaders`, `responseHeaders`, `requestBody`, and `responseBody`. `duration` defaults to `max(0, endedAt - startedAt)` when `endedAt` is supplied, otherwise zero. `status` and `endedAt` default to `null`. If `type` is omitted, `aborted: true` wins, status `null`/`0` means `network-error`, status >= 400 means `http-error`, and other statuses mean `success`. Explicit `type` overrides inference. `method` is trimmed and uppercased. Avoid using `record()` for requests already observed by an active interceptor.

A stored `RadarRequest` has `id`, `method`, redacted `url`, `status: number | null`, `duration`, `startedAt`, `endedAt: number | null`, `type`, `isSlow`, and `isDuplicate`. Optional sizes are numbers; optional headers are string maps; optional bodies are strings. Body fields appear only if supplied manually and the corresponding privacy flag is enabled. Body fields are **not** automatically populated by Fetch, XHR or Node HTTP(S).

## Events

Each recorded terminal request emits `'request'`. It may additionally emit `'slow-request'`, followed by one of `'http-error'`, `'network-error'`, or `'aborted'` based on classification. All event handlers receive the normalized, redacted `RadarRequest`. Success does not have a dedicated event. Event handlers are isolated from each other by the emitter.

```ts
const offError = radar.on('http-error', ({ status, url }) => {
  console.warn(status, url);
});
// Later: offError();
```

## Type and constant exports

Core exports types `Radar`, `RadarAdapter`, `RadarConfig`, `RadarOptions`, `RadarRequest`, `RadarRequestInput`, `RadarRequestType`, `RadarStats`, `RadarEventMap`, `RadarEventName`, `RadarEventHandler`, `EndpointStats`, and `RadarStorage` (the latter describes an internal storage contract, not a configurable storage option). Constants are `API_RADAR_VERSION`, `DEFAULT_MAX_REQUESTS`, `DEFAULT_SLOW_REQUEST_THRESHOLD`, `DEFAULT_DUPLICATE_WINDOW_MS`, and `DEFAULT_REDACT_HEADERS`.

For a dashboard, assign a Core instance to the element's `radar` **property**, not an HTML attribute. It reads Core methods/events only; `setTheme('light' | 'dark')` controls its theme. The dashboard's Refresh button re-reads the current history, which is useful after `clear()` (there is no clear event).
