# Configuration

Pass `RadarOptions` to `createRadar(options)`. Options are optional; nested groups are merged with defaults. The resolved read-only `radar.config` exposes the effective values. Invalid `storage.maxRequests`, `detection.slowRequestThreshold`, or `detection.duplicateWindowMs` throw at construction.

```ts
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({
  storage: { maxRequests: 200 },
  detection: { slowRequestThreshold: 750, duplicateWindowMs: 1500 },
  privacy: { redactQueryParams: ['token', 'api_key'] },
});
radar.start();
```

| Option                           | Default                                     | Behavior                                                                                                                                                     |
| -------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `enabled`                        | `true`                                      | When false, `start()` does nothing and `record()` returns `null`.                                                                                            |
| `adapter`                        | `'auto'`                                    | `'auto'` selects browser when `window` and `document` exist, otherwise Node. Force `'browser'` or `'node'` when necessary.                                   |
| `monitor.fetch`                  | `true`                                      | Observe global Fetch in the selected runtime.                                                                                                                |
| `monitor.xhr`                    | `true`                                      | Observe XHR in browser mode; ignored in Node mode.                                                                                                           |
| `monitor.nodeHttp`               | `true`                                      | Observe Node HTTP(S) with the Node entrypoint; ignored in browser mode.                                                                                      |
| `detection.slowRequestThreshold` | `1000`                                      | Milliseconds; a request is slow only when duration **exceeds** this non-negative value.                                                                      |
| `detection.duplicateRequests`    | `true`                                      | Mark repeated method + redacted full URL within the window.                                                                                                  |
| `detection.duplicateWindowMs`    | `1000`                                      | Non-negative milliseconds between request start times; equality counts.                                                                                      |
| `detection.errors`               | `true`                                      | Present in the resolved configuration; currently **not consulted** by the classifier. Do not rely on it to disable error detection.                          |
| `storage.type`                   | `'memory'`                                  | Only bounded in-memory storage is implemented; there is no public storage injection option.                                                                  |
| `storage.maxRequests`            | `500`                                       | Positive integer; oldest records are evicted when capacity is reached.                                                                                       |
| `privacy.captureRequestBody`     | `false`                                     | Include a supplied `record()` request body; interceptors do not capture bodies.                                                                              |
| `privacy.captureResponseBody`    | `false`                                     | Include a supplied `record()` response body; interceptors do not capture bodies.                                                                             |
| `privacy.redactHeaders`          | `['authorization', 'cookie', 'set-cookie']` | Case-insensitive exact header names, replaced with `[REDACTED]` in stored and emitted records. A custom list **replaces**, rather than extends, the default. |
| `privacy.redactQueryParams`      | `[]`                                        | Case-insensitive query parameter names. Matches are replaced with `[REDACTED]` (URL-encoded as `%5BREDACTED%5D`).                                            |

## Privacy boundaries

Interceptors observe metadata and do not clone or consume bodies. Fetch may provide response headers (excluding `set-cookie`); other adapters may have different metadata available. Header redaction only applies to headers actually present in a record. Query values not listed in `redactQueryParams` remain in stored URLs; configure this before calling `start()` if URLs may contain secrets. There is **no body redaction**: if you opt into bodies and supply a body via `record()`, sanitize it yourself before calling the method. Records stay in memory and are not transmitted by API Radar, but event handlers and UI consumers can access stored values.

```ts
const radar = createRadar({
  privacy: {
    redactHeaders: ['authorization', 'cookie', 'set-cookie', 'x-api-key'],
    redactQueryParams: ['token', 'password'],
    captureRequestBody: true,
  },
});
radar.start();
radar.record({
  method: 'POST',
  url: '/api/items?token=secret',
  startedAt: Date.now(),
  endedAt: Date.now(),
  status: 201,
  requestBody: '{"safe":true}', // Supplied manually; not read by an interceptor.
});
```

Avoid manually recording the same transport request that an enabled interceptor already observes; that would create two records.
