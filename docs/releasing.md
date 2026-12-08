# Releasing

Core and UI are published to npm under the `@dmsandhika` scope. Both packages use [Changesets](https://github.com/changesets/changesets) for versioning and changelogs, and are released by the manual **Release** GitHub Actions workflow.

## Flow

1. Every user-facing change to a publishable package ships with a changeset:

   ```bash
   pnpm changeset
   ```

   Select the affected package(s), choose a semver bump, and describe the change for users. Commit the changeset together with the change.

2. Run **Actions → Release → Run workflow** on `main`. The workflow first runs the full CI suite (Node 20/22/24 checks and Chromium tests), then:
   - if unreleased changesets exist, it opens or updates a `chore: version packages` pull request;
   - if that pull request has been merged, it publishes to npm with provenance and creates the git tags.

3. Merge the `chore: version packages` pull request, then run the workflow again to publish.

4. Create a GitHub release from the new tag, using the matching section of the package changelogs.

The workflow refuses to run from any ref other than `main`.

## Local pre-release checks

Normally CI covers this. To reproduce it from a clean checkout:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm test:browser
```

Inspect the tarballs:

```bash
out="$(mktemp -d)"
pnpm --dir packages/core pack --pack-destination "$out"
pnpm --dir packages/ui pack --pack-destination "$out"
tar -tzf "$out"/*.tgz
```

Each tarball should contain `package.json`, `README.md`, `LICENSE`, and only the intended `dist` files. UI must not bundle `@dmsandhika/api-radar` or `lit`; both are external at build time.

## Verifying a published version

From a clean directory:

```bash
npm view @dmsandhika/api-radar version
npm view @dmsandhika/api-radar-ui version

mkdir "$(mktemp -d)/consumer" && cd "$_"
npm init -y
npm install @dmsandhika/api-radar @dmsandhika/api-radar-ui
```

Do not announce a version as installable until both commands succeed.

## GitHub Actions setup

The Release workflow requires a repository secret named `NPM_TOKEN`: an npm granular access token with publish access to the `@dmsandhika` scope. `GITHUB_TOKEN` is provided by Actions for the release pull request and tags. The workflow also requests `id-token: write` so npm can attach provenance.

The secret is not committed. Rotate it if it is exposed.

### Token expiry and rotation

Granular npm tokens expire. Record the expiry date when you create the token, and rotate before it passes. An expired token fails the publish step with `E401`/`E403` or `ENEEDAUTH`.

To rotate:

1. On npmjs.com go to **Access Tokens → Generate New Token → Granular Access Token**. Use read and write permission, limit it to the `@dmsandhika` scope, and enable bypass 2FA (CI cannot answer an OTP prompt).
2. Copy the token (npm shows it only once) and store it: `gh secret set NPM_TOKEN`, or **Settings → Secrets and variables → Actions** in the repository.
3. Run the Release workflow once the next release is ready to confirm it works, then delete the old token on npmjs.com.

The token's full value cannot be recovered after creation; if it is lost, generate a new one.

## Rollback

npm does not support replacing an existing version. If a bad release ships, publish a patch version. Unpublishing is only possible within npm's limited time window and breaks consumers; prefer a fix-forward patch.
