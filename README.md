# API Radar

**See what your HTTP client is doing, without sending telemetry anywhere.**

API Radar is a lightweight, privacy-first HTTP observability toolkit for JavaScript applications. It observes browser Fetch/XHR and Node.js Fetch/HTTP(S), keeps bounded request history in memory, and can surface the data through events, typed queries, or an optional dashboard.

> **Status:** `0.1.0` published on npm. Core browser/Node instrumentation and the optional Lit dashboard are implemented. Browser automation and local benchmarks are available; the API may change before `1.0.0`.

## Why API Radar

- **Local by default.** No backend, account, or external telemetry.
- **Bounded history.** Keep the most recent 500 requests by default.
- **Redaction first.** Sensitive headers and configured query parameters are removed before storage or events.
- **Observational interception.** Patches never add, replace, or consume application requests/responses; automatically captured records do not include bodies.
- **Framework-agnostic Core.** Use events and queries directly, with any UI or framework.
- **Optional UI.** A standalone dashboard that consumes only the public Core API.

## Requirements

- Node.js 20+
- pnpm 9+ (the project pins pnpm 9.15.4)
- A browser with Fetch/XHR for browser examples

## Install

```bash
npm install @dmsandhika/api-radar
# Optional dashboard:
npm install @dmsandhika/api-radar-ui
```

No clone is required to use the packages. To develop the repository instead:

```bash
corepack enable
pnpm install
pnpm build
pnpm test
```

See the [installation guide](docs/installation.md) for browser and Node setup.

## Quick start

### Browser

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({
  detection: { slowRequestThreshold: 750 },
  privacy: { redactQueryParams: ['token'] },
});

radar.on('slow-request', (request) => {
  console.warn(`${request.method} ${request.url} took ${request.duration} ms`);
});

radar.start(); // Observes global fetch and XMLHttpRequest.

// Existing calls are recorded; no wrapping is required:
fetch('/api/items?token=secret');

// Teardown:
radar.destroy();
```

The stored URL is `/api/items?token=%5BREDACTED%5D`. Interceptors do not read request or response bodies, and the dashboard does not change that.

### Node.js

Use the explicit Node entrypoint when not relying on package conditional exports:

```js
import { createRadar } from '@dmsandhika/api-radar/node';

const radar = createRadar();
radar.on('request', ({ method, url, status }) => console.log(method, url, status));
radar.start(); // global fetch + node:http/https

// Make application requests here, then:
radar.destroy();
```

Use `monitor: { fetch: false }` or `monitor: { nodeHttp: false }` to opt out. The browser bundle does not import Node built-ins.

### Dashboard

```ts
import { createRadar } from '@dmsandhika/api-radar';
import '@dmsandhika/api-radar-ui'; // Registers <radar-dashboard>.

const radar = createRadar();
const dashboard = document.querySelector('radar-dashboard') as HTMLElement & {
  radar: typeof radar;
};
dashboard.radar = radar;
radar.start();
```

Add `<radar-dashboard></radar-dashboard>` to the page. The dashboard shows overview metrics, request details, percentiles, endpoint aggregation, filters, headers, and optional body previews. It never patches requests itself.

## Documentation

- [Installation](docs/installation.md) — workspace setup, browser and Node entrypoints.
- [Configuration](docs/configuration.md) — defaults, storage, detection, privacy boundaries.
- [Public API](docs/api.md) — lifecycle, `record()`, queries, events and types.
- [Architecture](docs/architecture.md) — adapters, data flow and safety model.
- [Examples](examples/README.md) — vanilla browser, React, Vue and Node.
- [Landing page](site/README.md) — static site preview and deployment notes.
- [Changelog](CHANGELOG.md) — release notes and known limitations.
- [GitHub release v0.1.0](https://github.com/dmsandhika/Api-Radar/releases/tag/v0.1.0).

## Examples

| Example                               | Description                                                   |
| ------------------------------------- | ------------------------------------------------------------- |
| [Vanilla](examples/vanilla/README.md) | Browser Fetch/XHR smoke test and dashboard with demo traffic. |
| [React](examples/react/README.md)     | Hook-based lifecycle with a live request list.                |
| [Vue](examples/vue/README.md)         | `setup()` lifecycle with a live request list.                 |
| [Node](examples/node/README.md)       | Loopback HTTP server, Fetch and `node:http` capture.          |

## How it works

```text
App transport -> shared runtime interceptor -> Radar.record()
Custom transport ---------------------------^
                                   |
                    normalize -> redact -> classify/flag
                                   |
                    bounded memory history -> events + queries
                                   |
                          optional dashboard
```

Duplicate detection compares method and **redacted full URL** for requests starting within the window (default 1000 ms). Slow means duration strictly greater than the threshold (default 1000 ms). Percentiles are nearest-rank over retained history. Endpoint stats group by method and pathname, ignoring origin/query.

## Development

```bash
pnpm --filter @dmsandhika/api-radar build
pnpm --filter @dmsandhika/api-radar test
pnpm typecheck
pnpm test:browser # Chromium; install with `pnpm exec playwright install chromium` first
pnpm lint
pnpm format:check
node scripts/benchmark.mjs # after pnpm build; localhost timings are environment-sensitive
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidance.

## Principles

- Privacy-preserving defaults; no external telemetry.
- No automatic request/response body capture.
- Bounded memory and predictable lifecycle.
- Instrumentation must preserve application behavior.
- The UI is optional and never a Core dependency.

## License

[MIT](LICENSE)
