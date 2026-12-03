# Releasing

Core and UI are published to npm under the `@dmsandhika` scope. Both packages use Changesets for versioning and changelogs.

## Pre-release checks

From a clean checkout:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm test:browser
```

Then inspect both package tarballs:

```bash
pnpm --dir packages/core pack --pack-destination /tmp
pnpm --dir packages/ui pack --pack-destination /tmp
```

Each tarball should contain `package.json`, `README.md`, `LICENSE`, and only the intended `dist` files. UI must not bundle `@dmsandhika/api-radar` or `lit`; both are external at build time.

## First publication

The initial versions are already `0.1.0`. The initial-release Changeset records release notes without applying a version bump; do not run `pnpm version-packages` before the first publish. After publishing, subsequent changes should use new Changesets and the release pull request workflow.

1. Authenticate to npm with an account that can publish to the `@dmsandhika` scope. Enable 2FA or use a granular access token with publish rights.
2. Publish Core first because UI declares it as a peer dependency:

   ```bash
   pnpm build
   (cd packages/core && npm publish --access public)
   ```

3. Publish UI:

   ```bash
   (cd packages/ui && npm publish --access public)
   ```

4. Verify from a clean directory:

   ```bash
   mkdir /tmp/api-radar-consumer && cd /tmp/api-radar-consumer
   npm init -y
   npm install @dmsandhika/api-radar @dmsandhika/api-radar-ui
   ```

5. Tag the release and create a GitHub release with the changelog.

Do not claim the packages are installable until `npm view @dmsandhika/api-radar version` and the clean install above succeed.

## Subsequent releases

```bash
pnpm changeset
```

Select the affected package(s), choose a semver bump, and describe the user-facing change. Commit the changeset with the feature or fix. When the release pull request is merged, the Release workflow publishes updated packages and creates tags.

## GitHub Actions setup

The Release workflow is manual (`workflow_dispatch`) and requires a repository secret named `NPM_TOKEN` containing an npm granular access token with publish access to the `@dmsandhika` scope. `GITHUB_TOKEN` is provided by Actions for the release pull request and tags.

The secret is not committed. Rotate it if it is exposed.

## Rollback

npm does not support replacing an existing version. If a bad release ships, publish a patch version. Unpublishing is only possible within npm's limited time window and breaks consumers; prefer a fix-forward patch.
