# API Radar

> See what your API is really doing.

A lightweight, privacy-first HTTP observability toolkit for JavaScript applications.

## Packages

- `@dmsandhika/api-radar` — framework-agnostic monitoring core.
- `@dmsandhika/api-radar-ui` — optional dashboard (planned).

## Status

🚧 Early development. APIs are not stable and this package is not published yet.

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
