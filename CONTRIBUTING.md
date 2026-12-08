# Contributing

Thanks for considering a contribution to API Radar.

## Before contributing

1. Open or review an issue describing the change.
2. Keep pull requests focused.
3. Add tests for behavior changes.
4. Update documentation for public API changes.
5. Verify that instrumentation does not alter application request behavior.

## Local development

```bash
corepack enable
pnpm install
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm test:browser   # needs: pnpm exec playwright install chromium
```

CI runs the same checks on Node 20, 22, and 24. The packages support Node 20+, but the release tooling (`pnpm changeset`) needs Node 22.11 or newer.

## Changesets

If your change affects a published package (`@dmsandhika/api-radar` or `@dmsandhika/api-radar-ui`), add a changeset and commit it with the change:

```bash
pnpm changeset
```

Docs-only, test-only, and tooling changes do not need one. See [docs/releasing.md](docs/releasing.md).

## Commit messages

Use Conventional Commit-style messages:

- `feat: ...`
- `fix: ...`
- `test: ...`
- `docs: ...`
- `refactor: ...`
- `chore: ...`

## Pull requests

A pull request should include:

- A clear description.
- Tests and relevant edge cases.
- Documentation updates where needed.
- Any compatibility or privacy implications.
