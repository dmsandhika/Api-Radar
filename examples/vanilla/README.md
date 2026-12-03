# Vanilla browser examples

Manual smoke tests for browser Fetch/XHR interception and the optional Lit dashboard.

## Dashboard

```bash
node examples/vanilla/vite-dashboard.mjs
```

Open http://127.0.0.1:4174/dashboard.html. Use the demo buttons to generate requests, then inspect the overview cards, live stream, request details, latency, filters, and themes. Vite serves source files locally; this is a development example, not a production build.

## Interceptor-only smoke test

## Run

```bash
pnpm build
node examples/vanilla/server.mjs
```

Open http://127.0.0.1:4173.

## What to verify

| Action              | Expected record                              |
| ------------------- | -------------------------------------------- |
| Fetch 200           | `type: success`, `status: 200`, duration > 0 |
| Fetch 500           | `type: http-error`, `status: 500`            |
| Fetch slow          | `isSlow: true` (threshold 1000 ms)           |
| Fetch network error | `type: network-error`, `status: null`        |
| Fetch abort         | `type: aborted`, `status: null`              |
| XHR 200 / 500       | same classification as Fetch                 |
| XHR abort           | `type: aborted`                              |

Also verify:

- The `token=secret` query value in “Fetch 200” is stored as `%5BREDACTED%5D`.
- Clicking **Stop** restores the original `fetch` and `XMLHttpRequest` functions. The status line shows `Fetch patched: false` and `XHR patched: false`.
- While stopped, new requests still complete but are not recorded.
- Clicking **Start again** re-enables capture.

Requests are printed as JSON below the buttons. `window.radar` is exposed for DevTools inspection.
