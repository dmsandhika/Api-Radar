# Vue example

Requires Node.js 20+, pnpm 9+, and Vue 3 installed for this local example. From the repository root:

```bash
pnpm install
pnpm add -D -w vue
pnpm exec vite --config examples/vue/vite.config.mjs
```

Open http://127.0.0.1:4177, then click **Make a request**. Vite aliases Core to its local browser source so publishing is not required. Vue is intentionally not part of the repository's package configuration; the install command changes your local workspace manifest/lockfile, so revert those local changes if you only wanted to try the demo. The button calls a public external test API and needs network access. Browser CORS/network failures are recorded as network errors.

The Radar instance lives outside `setup()` and is stopped on unmount; the `'request'` subscription is also removed. The list uses snapshots returned by `getRequests()`, not interceptor internals.
