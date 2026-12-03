# Installation and first run

> API Radar is currently a source-workspace project (v0.1.0). The packages have not been published to npm. Do not use `npm install @dmsandhika/api-radar` yet.

## Requirements

Node.js 20+ and pnpm 9+ (the repository uses pnpm 9.15.4). Clone the repository, then from its root:

```bash
corepack enable
pnpm install
pnpm build
pnpm test
```

The workspace packages are `@dmsandhika/api-radar` (Core) and `@dmsandhika/api-radar-ui` (optional Lit dashboard). For a local project, use pnpm workspace dependencies (`workspace:*`) when it is part of this workspace, or link the built package locally. The UI is currently marked private and is not independently installable from a registry. The [examples](../examples/README.md) run directly from this checkout.

## Browser

Import the Core package in a bundled browser application and start it **before** the requests you want to observe:

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });
const unsubscribe = radar.on('request', (request) => console.log(request));
radar.start();

// On app teardown:
unsubscribe();
radar.destroy();
```

The browser entrypoint observes global `fetch` and `XMLHttpRequest` by default. It records completed requests, not in-flight activity. Add the optional UI with `import '@dmsandhika/api-radar-ui'`, a `<radar-dashboard>` element, and assign `element.radar = radar` before starting. See the [vanilla dashboard](../examples/vanilla/README.md).

## Node.js

Import from `@dmsandhika/api-radar/node` explicitly when running a local build, or use the package root when your resolver honors its Node conditional export. The Node entrypoint enables instrumentation of global `fetch` and `node:http` / `node:https`:

```js
import { createRadar } from '@dmsandhika/api-radar/node';

const radar = createRadar();
radar.on('request', ({ method, url, status }) => console.log(method, url, status));
radar.start();
// Execute application requests here; call radar.destroy() at shutdown.
```

Use `monitor: { nodeHttp: false }` to observe only Fetch. If your tooling resolves the browser/default bundle rather than the Node conditional export, use `/node`; the browser bundle does not import Node built-ins and will not register the HTTP(S) installer. The [Node example](../examples/node/README.md) runs without a registry installation.

## Next steps

- [Configuration](configuration.md) — capture options, storage and privacy.
- [Public API](api.md) — lifecycle, events and record shapes.
- [Architecture](architecture.md) — runtime adapters and data flow.

Instrumentation is process/global-runtime scoped. `stop()` removes this instance's subscription and restores the original functions when the last Radar subscriber stops, provided no other code replaced the patched function afterward. `destroy()` also clears history and listeners. Neither setting body-capture flags nor installing the dashboard makes interceptors read request or response bodies.
