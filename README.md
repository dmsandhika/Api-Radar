# API Radar

> See what your API is really doing.

A lightweight, privacy-first HTTP observability toolkit for JavaScript applications.

## Packages

- `@dmsandhika/api-radar` — framework-agnostic monitoring core.
- `@dmsandhika/api-radar-ui` — optional dashboard (planned).

## Status

🚧 Early development. Browser Fetch/XHR interception is available; Node.js adapters and real-browser integration tests are not yet complete. APIs are not stable and this package is not published yet.

In browser environments, `start()` captures Fetch and XHR automatically. In Node.js, `start()` does not capture traffic yet; `record()` remains available for manual integration.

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

## Core engine (manual integration)

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({ storage: { maxRequests: 500 } });
radar.on('request', (request) => console.log(request));
radar.start();

// Until runtime adapters land, records must be supplied manually.
radar.record({
  method: 'GET',
  url: '/api/items',
  status: 200,
  startedAt: Date.now() - 50,
  endedAt: Date.now(),
});

console.log(radar.getStats());
radar.destroy();
```

Sensitive headers are redacted before records are stored or emitted. Configure `privacy.redactQueryParams` to redact secrets in URLs. `record()` accepts only terminal requests; request and response bodies are not part of the current data model.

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
