# Releasing

Core and UI are published to npm under the `@dmsandhika` scope. Both packages use [Changesets](https://github.com/changesets/changesets) for versioning and changelogs, and are released by the **Release** GitHub Actions workflow.

## Flow

Releases are automatic once changes reach `main`.

1. Every user-facing change to a publishable package ships with a changeset:

   ```bash
   pnpm changeset
   ```

   Select the affected package(s), choose a semver bump, and describe the change for users. Commit the changeset together with the change.

2. When a pull request with changesets is merged to `main`, the **Release** workflow runs the full CI suite (Node 20/22/24 checks and Chromium tests). If it passes, it opens or updates a `chore: version packages` pull request that bumps versions and changelogs.

3. Merge the `chore: version packages` pull request. The Release workflow runs again and, after CI passes, publishes to npm with provenance and creates the git tags and GitHub releases.

Changes without a changeset (docs, tests, tooling, dependency updates) never publish anything. The workflow can also be started by hand from **Actions → Release → Run workflow**, and it refuses to run from any ref other than `main`.

### Approving the publish on npm

npm may hold the publish in the **Staged Packages** tab on npmjs.com instead of releasing it immediately. The Release workflow still reports success and the git tags and GitHub releases are created, but `npm view` keeps showing the old version until you approve.

1. Open **Staged Packages** on npmjs.com and wait for the malware scan to finish (a few minutes). The approve button is disabled until then.
2. Approve `@dmsandhika/api-radar` first, then `@dmsandhika/api-radar-ui` (UI has Core as a peer dependency). Approval asks for 2FA.
3. Tarballs can take a few more minutes to propagate, so a fresh `npm install` may return 404 briefly after approval. Verify with the steps below.

Pull requests created with `GITHUB_TOKEN` do not trigger CI. The version PR only changes versions and changelogs, and the Release workflow verifies `main` again before publishing.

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

The repository setting **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** must be enabled so Changesets can open the version pull request.

Publishing uses [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored in the repository. Each package (`@dmsandhika/api-radar` and `@dmsandhika/api-radar-ui`) has a Trusted Publisher configured on npmjs.com (package → **Settings → Trusted Publisher → GitHub Actions**):

| Field              | Value                                   |
| ------------------ | --------------------------------------- |
| Owner / repository | `dmsandhika` / `Api-Radar`              |
| Workflow           | `release.yml`                           |
| Environment        | _(empty)_                               |
| Permissions        | `npm publish` (and `npm stage publish`) |

The Release workflow requests `id-token: write`, which lets npm authenticate the publish and attach provenance. It needs npm 11.5.1 or newer, which the Node 24 runner provides. If the workflow file is renamed, update the Trusted Publisher on both packages, or publishing fails with `E403`. A new package must publish once before its Trusted Publisher can be validated.

`GITHUB_TOKEN` is provided by Actions for the release pull request and tags.

## Rollback

npm does not support replacing an existing version. If a bad release ships, publish a patch version. Unpublishing is only possible within npm's limited time window and breaks consumers; prefer a fix-forward patch.
