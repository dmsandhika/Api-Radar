# React example

Requires Node.js 20+, pnpm 9+, and React/React DOM 18 or 19 installed for this local example. From the repository root:

```bash
pnpm install
pnpm add -D -w react react-dom
pnpm exec vite --config examples/react/vite.config.mjs
```

Open http://127.0.0.1:4176, then click **Make a request**. Vite aliases Core to its local browser source so publishing is not required. React dependencies are intentionally not part of the repository's package configuration; the install command changes your local workspace manifest/lockfile, so revert those local changes if you only wanted to try the demo. The button calls a public external test API and needs network access. Browser CORS/network failures are still recorded as network errors.

The singleton Radar instance avoids creating a new patch on every render. The effect subscribes, starts instrumentation, and removes its subscription and stops instrumentation on unmount. In development Strict Mode, effect setup/cleanup may run more than once; `start()` and `stop()` are idempotent.
