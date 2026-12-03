# @dmsandhika/api-radar

Privacy-first HTTP observability for JavaScript. Observe browser Fetch/XHR and Node.js Fetch/HTTP(S) without sending telemetry anywhere.

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar();
radar.on('slow-request', (request) => {
  console.warn(`${request.method} ${request.url} took ${request.duration} ms`);
});
radar.start();
```

- Bounded in-memory history (500 requests by default).
- Header and query-parameter redaction before storage or events.
- Slow, HTTP error, network error, and duplicate detection.
- Runtime interceptors never read request or response bodies.
- Framework-agnostic core; optional `@dmsandhika/api-radar-ui` dashboard.

Node.js users can import `@dmsandhika/api-radar/node` to instrument global Fetch and `node:http` / `node:https`.

Full documentation: [github.com/dmsandhika/Api-Radar](https://github.com/dmsandhika/Api-Radar).

MIT licensed.
