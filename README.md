# API Radar

> See what your API is really doing.

A lightweight, privacy-first HTTP observability toolkit for JavaScript applications.

## Packages

- `@dmsandhika/api-radar` — framework-agnostic monitoring core.
- `@dmsandhika/api-radar-ui` — optional Lit dashboard.

## Status

🚧 Early development. Browser Fetch/XHR, Node Fetch/HTTP(S), and the optional dashboard are implemented; automated real-browser integration tests remain pending. APIs are not stable and these packages are not published yet.

In browsers, `start()` captures Fetch and XHR automatically. In Node.js, the package's conditional export selects the Node entrypoint for Fetch and HTTP(S) capture; `/node` is also available explicitly. `record()` remains available for manual integration.

## Requirements

- Node.js 20+
- pnpm 9+

## Getting started

```bash
corepack enable
pnpm install
pnpm build
pnpm test
```

## Browser monitoring

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar();
radar.on('request', (request) => console.log(request));
radar.start(); // Patches browser Fetch and XMLHttpRequest.

// Your existing fetch() and XMLHttpRequest calls are captured automatically.
radar.stop(); // Restores the originals when no other Radar instance uses them.
```

## Optional dashboard

```ts
import { createRadar } from '@dmsandhika/api-radar';
import '@dmsandhika/api-radar-ui';

const radar = createRadar();
(document.querySelector('radar-dashboard') as HTMLElement & { radar: typeof radar }).radar = radar;
radar.start();
```

Add `<radar-dashboard></radar-dashboard>` to the page. The UI reads the public Core API only, and never patches HTTP requests itself. It displays overview stats, a live request table, latency percentiles, endpoint aggregation, filters, headers, and optional body previews. Bodies are absent by default; `record()` can supply them only when `privacy.captureRequestBody` / `privacy.captureResponseBody` are enabled. Runtime interceptors do **not** read request or response bodies.

Try the [browser dashboard example](examples/vanilla/README.md).

## Node.js monitoring

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar();
radar.on('request', (request) => console.log(request));
radar.start(); // Patches global fetch plus node:http / node:https.

// fetch(), http.get(), http.request(), https.get(), and https.request()
// are captured automatically. Bodies are never read by the adapter.
```

Use `monitor: { fetch: false }` or `monitor: { nodeHttp: false }` to opt out. Conditional exports keep the browser bundle free of Node builtins.

## Core engine (manual integration)

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({ storage: { maxRequests: 500 } });
radar.on('request', (request) => console.log(request));
radar.start();

// For custom transports, records can still be supplied manually.
radar.record({
  method: 'GET',
  url: '/api/items',
  status: 200,
  startedAt: Date.now() - 50,
  endedAt: Date.now(),
});

console.log(radar.getStats()); // Includes P50, P95, P99 latency.
console.log(radar.getEndpointStats()); // Groups by method + pathname.
radar.destroy();
```

Sensitive headers are redacted before records are stored or emitted. Configure `privacy.redactQueryParams` to redact secrets in URLs. `record()` accepts only terminal requests; request and response bodies are not part of the current data model.

Duplicate detection compares method and redacted full URL for requests starting within `detection.duplicateWindowMs` (default: 1000 ms). Disable it with `detection.duplicateRequests: false`. `getStats()` calculates P50/P95/P99 using nearest-rank percentiles from bounded history; `getEndpointStats()` groups by method and URL pathname, ignoring query parameters and origin.

## Repository structure

```text
packages/
  core/       Core monitoring package
  ui/         Optional dashboard package (placeholder)
examples/     Usage examples
docs/         Architecture and development documentation
```

## Development

```bash
pnpm --filter @dmsandhika/api-radar build
pnpm --filter @dmsandhika/api-radar test
pnpm typecheck
pnpm lint
```

## Principles

- No external telemetry or backend by default.
- Request and response bodies are not captured by default.
- Bounded in-memory request history.
- Instrumentation must preserve application request behavior.
- UI is optional and must never be a dependency of Core.

## License

MIT. See [LICENSE](LICENSE).
