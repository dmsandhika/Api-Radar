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
pnpm test
pnpm typecheck
pnpm lint
```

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
