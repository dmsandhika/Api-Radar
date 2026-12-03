# Examples

Run these from the repository root with Node.js 20+ and pnpm 9+. Packages are not published yet; the examples use local source or built output.

| Example                              | What it demonstrates                         | Run instructions               |
| ------------------------------------ | -------------------------------------------- | ------------------------------ |
| [Vanilla browser](vanilla/README.md) | Fetch/XHR smoke tests and optional dashboard | Built-in Vite/server commands  |
| [React](react/README.md)             | Hook lifecycle and request subscription      | Vite + locally installed React |
| [Vue](vue/README.md)                 | Vue lifecycle and request subscription       | Vite + locally installed Vue   |
| [Node.js](node/README.md)            | Global Fetch and `node:http` capture         | Built Core Node entrypoint     |

These examples observe request metadata only. Enabling body flags does not make interceptors read bodies; see [configuration](../docs/configuration.md).
