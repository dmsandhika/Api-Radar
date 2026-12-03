# Node.js example

From the repository root, with Node.js 20+ and pnpm 9+:

```bash
pnpm install
pnpm --filter @dmsandhika/api-radar build
node examples/node/index.mjs
```

The example imports the local built **Node entrypoint** (no published package needed), starts a loopback HTTP server, performs one `fetch` and one `node:http.get`, and prints observed metadata plus stats. It shuts down the server and Radar in `finally`. No request or response bodies are observed by the interceptors; the application's own `response.json()` remains unaffected.
