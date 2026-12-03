# API Radar — Project Development Plan

> **Tagline:** See what your API is really doing.  
> **Description:** A lightweight HTTP observability toolkit for JavaScript applications.  
> **Author:** Dimas Andhika  
> **Repository:** `dmsandhika/api-radar`  
> **NPM scope:** `@dmsandhika`  
> **License:** MIT  
> **Language:** TypeScript  
> **Distribution:** GitHub + NPM

---

## Progress

> Last updated: 2026-12-03

| Milestone                      | Status      |
| ------------------------------ | ----------- |
| M0 — Project Foundation        | ✅ Complete |
| M1 — Core Engine               | ✅ Complete |
| M2 — Browser Adapter           | ✅ Complete |
| M3 — Node.js Adapters          | ✅ Complete |
| M4 — Detection Engine          | ✅ Complete |
| M5 — Dashboard UI              | ✅ Complete |
| M6 — Documentation and Quality | ✅ Complete |
| M7 — Public Release            | ✅ Complete |
| Future feature updates         | 📋 Backlog  |

**Current state:** Core and optional Lit dashboard are published as `0.1.0` on npm with a GitHub release. Browser Fetch/XHR has Chromium integration tests; Node Fetch/HTTP(S) and detection/analytics have automated tests. History is bounded and in memory only. Future work below has no schedule or committed version.

---

## 1. Product Vision

API Radar is an open-source toolkit that monitors HTTP activity in JavaScript applications.

It helps developers understand API behavior without requiring an external monitoring server, database, or hosted observability service.

### Problems to solve

- Identify slow API requests.
- Detect repeated or duplicate requests.
- Surface HTTP and network errors.
- Summarize endpoint performance.
- Reduce the need to manually inspect browser DevTools.

### Product principles

1. **Zero backend dependency** — monitoring runs in the application runtime.
2. **Privacy first** — sensitive data is not captured by default.
3. **Lightweight** — minimize runtime overhead.
4. **Framework agnostic** — usable with Vanilla JS, React, Vue, and other frameworks.
5. **Extensible** — adapters, detectors, storage, and UI remain modular.
6. **Non-invasive** — monitoring must not change application request behavior.

---

## 2. Package Ecosystem

The project uses a monorepo with independently publishable packages.

| Package                        | Responsibility            | Priority |
| ------------------------------ | ------------------------- | -------- |
| `@dmsandhika/api-radar`        | Core monitoring engine    | MVP      |
| `@dmsandhika/api-radar-ui`     | Optional visual dashboard | P2       |
| `@dmsandhika/api-radar-react`  | React integration         | Future   |
| `@dmsandhika/api-radar-vue`    | Vue integration           | Future   |
| `@dmsandhika/api-radar-export` | HAR and advanced export   | Future   |

Core must work independently. UI consumes the public Core API and must not implement its own HTTP instrumentation.

---

## 3. Runtime Strategy

The long-term target is browser and Node.js support, implemented through separate runtime adapters.

### Browser

- Fetch API instrumentation.
- XMLHttpRequest instrumentation.
- Browser request lifecycle handling.

### Node.js

- Global Fetch instrumentation.
- Node HTTP/HTTPS instrumentation.
- Node request lifecycle handling.

Do not assume browser Fetch and Node HTTP use the same interception mechanism. Keep adapters isolated behind shared interfaces.

---

## 4. Technology Stack

| Area            | Technology                          |
| --------------- | ----------------------------------- |
| Language        | TypeScript                          |
| Monorepo        | pnpm workspaces                     |
| Build           | tsup                                |
| Unit testing    | Vitest                              |
| Browser testing | Playwright                          |
| Dashboard       | Lit + CSS                           |
| Documentation   | Markdown initially; VitePress later |
| Linting         | ESLint                              |
| Formatting      | Prettier                            |
| Versioning      | Changesets                          |
| CI              | GitHub Actions                      |
| Registry        | NPM                                 |

---

## 5. Repository Structure

```text
api-radar/
├── packages/
│   ├── core/
│   │   ├── src/
│   │   │   ├── core/
│   │   │   ├── engine/
│   │   │   ├── interceptors/
│   │   │   │   ├── fetch/
│   │   │   │   ├── xhr/
│   │   │   │   └── node-http/
│   │   │   ├── detectors/
│   │   │   ├── events/
│   │   │   ├── storage/
│   │   │   ├── privacy/
│   │   │   ├── adapters/
│   │   │   └── index.ts
│   │   └── tests/
│   └── ui/
│       ├── src/
│       └── tests/
├── examples/
│   ├── vanilla/
│   ├── react/
│   ├── vue/
│   └── node/
├── docs/
├── .github/workflows/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── vitest.config.ts
├── README.md
├── PROJECT-PLAN.md
├── CONTRIBUTING.md
└── LICENSE
```

---

## 6. Feature Specification

### P0 — MVP / Required Core Features

- [x] Fetch interceptor (browser).
- [x] XMLHttpRequest interceptor (browser).
- [x] Node global Fetch adapter.
- [x] Node HTTP/HTTPS adapter (via `/node` entrypoint).
- [x] Normalized request history.
- [x] Duration tracking (browser adapters measure automatically; Core also calculates from timestamps).
- [x] HTTP error detection (classification of records provided by adapters).
- [x] Network error detection (classification of records provided by adapters).
- [x] Slow request detection (based on normalized duration).
- [x] Event emitter.
- [x] Bounded in-memory storage.
- [x] Privacy redaction (headers by default; query parameters configurable).
- [x] Start, stop, clear, and destroy lifecycle (Core, browser, and Node adapters).

### P1 — Advanced Monitoring (Released and Future Candidates)

- [x] Duplicate request detection (method + redacted URL within configurable time window).
- [x] Request grouping (method + URL pathname).
- [x] P50, P95, and P99 latency (nearest-rank).
- [x] Endpoint aggregation.
- [ ] Request filtering.
- [ ] JSON export.
- [ ] Request correlation IDs.

### P2 — Dashboard UI

- [x] Overview analytics.
- [x] Live request stream.
- [x] Request detail inspector.
- [x] Request and response headers (when provided by Core).
- [x] Optional JSON body preview (manual `record()` opt-in; interceptors do not read bodies).
- [x] Performance charts (P50/P95/P99 latency bars).
- [x] Error explorer (status filter and detailed inspector).
- [x] Search and filters.
- [x] Dark and light themes.

### P3 — Ecosystem

- [ ] React integration.
- [ ] Vue integration.
- [ ] HAR export.
- [ ] Custom plugins.
- [ ] Custom detectors.
- [ ] Custom storage adapters.

---

## 7. Public API Sketch

This illustrative usage is supported by the released Core. For the exact current types, options, and behavior, see [Public API](docs/api.md) and [Configuration](docs/configuration.md).

```typescript
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({
  enabled: true,
  adapter: 'auto',

  monitor: {
    fetch: true,
    xhr: true,
  },

  detection: {
    slowRequestThreshold: 1000,
    duplicateRequests: true,
    errors: true,
  },

  storage: {
    type: 'memory',
    maxRequests: 500,
  },

  privacy: {
    captureRequestBody: false,
    captureResponseBody: false,
    redactHeaders: ['authorization', 'cookie', 'set-cookie'],
  },
});

radar.start();

radar.on('request', (request) => {
  console.log(request);
});

radar.on('slow-request', (request) => {
  console.warn('Slow request:', request.url);
});

console.log(radar.getStats());
```

### Selected methods (released)

- `start()`
- `stop()`
- `clear()`
- `destroy()`
- `getRequests()`
- `getStats()`
- `getSlowRequests()`
- `getErrors()`
- `on(event, handler)`
- `off(event, handler)`

### Event semantics

- `request`: a request reached a terminal state.
- `slow-request`: a request exceeded the configured threshold.
- `http-error`: an HTTP error response was received.
- `network-error`: no usable HTTP response was received due to a transport failure.
- `aborted`: the request was aborted.

HTTP 500 is an HTTP error, not a network error. Aborted requests must not be mislabeled as generic network failures.

---

## 8. Request Data Model

```typescript
export interface RadarRequest {
  id: string;
  method: string;
  url: string;
  status: number | null;
  duration: number;
  startedAt: number;
  endedAt: number | null;
  requestSize?: number;
  responseSize?: number;
  type: 'success' | 'http-error' | 'network-error' | 'aborted';
  isSlow: boolean;
  isDuplicate: boolean;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: string; // Only when supplied to record() and explicitly enabled.
  responseBody?: string; // Interceptors do not read bodies.
}
```

Additional fields such as initiator and correlation ID may be introduced in a future update. Sensitive values must be redacted before storage and event emission.

---

## 9. Architecture

```text
Application
  |
  v
API Radar SDK
  |
  +--> Browser Fetch Adapter
  +--> Browser XHR Adapter
  +--> Node Fetch Adapter
  +--> Node HTTP/HTTPS Adapter
          |
          v
     Request Normalizer
          |
          v
     Processing Engine
          |
          +--> Privacy Redactor
          +--> Slow Detector
          +--> Error Detector
          +--> Duplicate Detector
          +--> Statistics Analyzer
          |
          v
     Storage Interface
          |
          +--> Memory Store
          +--> Future Custom Stores
          |
          v
     Public API + Event Emitter
          |
          +--> Application Code
          +--> Optional API Radar UI
```

### Architecture rules

1. Core must not import or depend on UI.
2. Runtime-specific instrumentation lives in adapters.
3. All adapters produce the same normalized request model.
4. Storage is replaceable through a defined interface.
5. Detection modules are independently testable.
6. UI consumes public Core APIs only.
7. Instrumentation preserves original request behavior.

---

## 10. Privacy and Reliability Requirements

### Privacy

- Request and response bodies are disabled by default.
- Authorization, Cookie, and Set-Cookie headers are redacted.
- Redaction occurs before data is stored or emitted.
- Query parameters containing secrets can be configured for redaction.
- Users can configure additional redaction rules.
- No telemetry is sent externally by default.

### Non-invasive instrumentation

- Never execute the original request more than once.
- Never consume or lock the application's response body.
- Preserve original response and error behavior.
- Preserve XHR method context and lifecycle behavior.
- Restore original globals when destroyed, where safe.
- Handle multiple Radar instances without clobbering patches.
- Keep request history bounded.

### Performance

- Use bounded storage.
- Avoid expensive synchronous work in the request hot path.
- Keep dashboard rendering separate from request capture.
- Benchmark instrumentation overhead.
- Ensure repeated start/stop cycles do not leak listeners or references.

---

## 11. Development Roadmap

### M0 — Project Foundation

- [x] Create public GitHub repository.
- [x] Set up pnpm monorepo.
- [x] Configure TypeScript strict mode.
- [x] Configure build tooling.
- [x] Configure Vitest.
- [x] Configure ESLint and Prettier.
- [x] Add MIT license.
- [x] Add contribution guidelines.
- [x] Define package naming and export conventions.

**Deliverable:** ✅ Monorepo with working build and test commands.

### M1 — Core Engine

- [x] Implement `createRadar()`.
- [x] Implement lifecycle manager.
- [x] Implement event emitter.
- [x] Define request and event types.
- [x] Implement memory storage.
- [x] Implement bounded history.
- [x] Implement public query API.
- [x] Add core unit tests.

**Deliverable:** ✅ Runtime-independent Core engine (manual `record()` hook; adapters remain in M2–M3).

### M2 — Browser Adapter

- [x] Implement Fetch instrumentation.
- [x] Implement XMLHttpRequest instrumentation.
- [x] Normalize request records.
- [x] Measure request duration.
- [x] Handle HTTP errors.
- [x] Handle network errors.
- [x] Handle aborts.
- [x] Restore original functions (where safe; shared patches across instances).
- [x] Add automated browser integration tests (Chromium / Playwright; Fetch/XHR success, HTTP and network errors, aborts, teardown, and dashboard smoke test).

**Deliverable:** ✅ Browser request monitoring with real-Chromium validation.

### M3 — Node.js Adapters

- [x] Implement Node global Fetch adapter.
- [x] Implement HTTP/HTTPS instrumentation (synchronous `/node` entrypoint).
- [x] Normalize Node request records.
- [x] Handle Node request lifecycle.
- [x] Add Node compatibility tests (HTTP server, Fetch, HTTPS patching).
- [x] Verify adapter teardown behavior.

**Deliverable:** ✅ Node.js request monitoring (HTTPS live-request validation may be expanded later).

### M4 — Detection Engine

- [x] Implement slow request detector.
- [x] Implement HTTP error detector.
- [x] Implement network error detector.
- [x] Implement duplicate request detector.
- [x] Implement latency statistics.
- [x] Implement endpoint aggregation.
- [x] Add detector tests.

**Deliverable:** ✅ Monitoring and detection features.

### M5 — Dashboard UI

- [x] Create dashboard shell.
- [x] Build overview cards.
- [x] Build live request table.
- [x] Build request detail inspector.
- [x] Add headers viewer.
- [x] Add optional body preview (manually supplied data only; privacy opt-in).
- [x] Add latency charts (P50/P95/P99 bars).
- [x] Add filters and search.
- [x] Add dark and light themes.
- [x] Test UI against the public Core API (Vitest + happy-dom).

**Deliverable:** ✅ Optional UI package. Real-browser visual validation remains a separate M6 quality gate.

### M6 — Documentation and Quality

- [x] Write README.
- [x] Write installation guide.
- [x] Document configuration.
- [x] Document public API.
- [x] Add Vanilla JS example.
- [x] Add React example.
- [x] Add Vue example.
- [x] Add Node.js example.
- [x] Add architecture documentation.
- [x] Add browser integration tests (Chromium; other engines pending).
- [x] Add performance benchmarks (localhost Fetch and manual `record()`; results are environment-dependent).
- [x] Verify package contents and exports (Core/UI tarballs; clean npm install; Node ESM/CJS and UI import smoke test).

**Deliverable:** ✅ Documentation and local quality gates complete. Publication readiness remains M7.

### M7 — Public Release

- [x] Configure GitHub Actions CI (push/PR workflow; GitHub run passed on `37e24b2`).
- [x] Configure Changesets.
- [x] Configure NPM publishing (manual release workflow and package metadata).
- [x] Test installation in clean projects from npm registry (npm install 0.1.0, ESM/CJS/Node/UI imports and TypeScript typecheck).
- [x] Publish Core package (`@dmsandhika/api-radar@0.1.0` on npm).
- [x] Publish UI package (`@dmsandhika/api-radar-ui@0.1.0` on npm).
- [x] Create GitHub release (`v0.1.0`).
- [x] Publish changelog (`CHANGELOG.md`).

**Deliverable:** ✅ Public npm packages and GitHub release.

---

## 12. Future Feature Backlog (Unscheduled)

These are candidates, not promises or dated milestones. Choose scope based on user feedback, privacy impact, maintenance cost, and measured performance. A feature is done only after tests, documentation, CI, and a versioned release. No item below is part of `0.1.0`.

### Near-term candidates — Core usability

- [ ] Add a typed query/filter API over **retained** requests (method, status/type, URL, slow/duplicate, time range). Document that filtering cannot recover evicted records.
- [ ] Add opt-in JSON export of the redacted retained history, with schema/version metadata and explicit warnings about sensitive query values and manually supplied bodies.
- [ ] Clarify request correlation design: avoid implying generated internal IDs are propagated across services. Define explicit correlation-ID input/extraction with configurable header redaction before implementing it.
- [ ] Review the inactive `detection.errors` option and either implement its intended behavior or remove it in a compatible version.

### History and analysis — only if needed

- [ ] Determine whether users need daily aggregates or actual old request details; define retention, memory budgets, and privacy model before storage changes.
- [ ] If justified, provide bounded time-bucket summaries separate from the request-detail ring buffer, with clear reset semantics and tests for long-running sessions.
- [ ] Consider optional persistent/custom storage adapters only with explicit opt-in, retention controls, and redaction guarantees. Never make persistence the default.
- [ ] Add dashboard time-range and pagination controls only when the underlying data source supports them; do not present UI filters as historical search.

### Ecosystem and export

- [ ] Evaluate dedicated React/Vue bindings after real integration demand; current examples work without framework-specific packages.
- [ ] Define a HAR export with a privacy review (headers, URL query, body defaults) before implementation.
- [ ] Specify plugin/custom-detector extension points with lifecycle and isolation tests before exposing a stable API.

### Quality and release maintenance

- [ ] Expand browser coverage beyond Chromium (Firefox/WebKit) and verify production-bundle consumption in a clean browser project.
- [ ] Extend live HTTPS/Node compatibility tests and benchmark repeated start/stop, high request volume, and dashboard rendering under bounded history.
- [ ] Review npm trusted publishing (OIDC) in place of a long-lived token, and validate the Changesets release workflow on a real subsequent version.

**Next decision point:** Select a small, independently releasable slice from this backlog. Keep the remaining items unscheduled until their requirements are validated.

---

## 13. Git Workflow

```text
main
 |
 +-- feat/core-engine
 +-- feat/fetch-interceptor
 +-- feat/xhr-interceptor
 +-- feat/node-adapter
 +-- feat/detection-engine
 +-- feat/dashboard
       |
       v
   Pull Request
       |
       v
   Tests + Lint
       |
       v
     Review
       |
       v
      main
       |
       v
  GitHub Release
       |
       v
   NPM Publish
```

### Commit convention

```text
feat: add fetch interceptor
fix: restore original fetch on destroy
test: add xhr interceptor tests
docs: update installation guide
refactor: separate detection engine
```

---

## 14. Definition of Done

A feature is complete only when:

- [ ] Source code is implemented.
- [ ] TypeScript types are available.
- [ ] Unit tests cover normal behavior.
- [ ] Edge cases are handled.
- [ ] Original request behavior is preserved.
- [ ] Sensitive data is protected.
- [ ] Documentation is updated.
- [ ] Build succeeds.
- [ ] CI passes.

### Release quality gates

| Requirement               | Target                                          |
| ------------------------- | ----------------------------------------------- |
| TypeScript strict mode    | Required                                        |
| Unit tests                | Core modules covered                            |
| Browser integration tests | Required                                        |
| Node integration tests    | Required before Node support is declared stable |
| Privacy protection        | Safe defaults                                   |
| Framework dependency      | None in Core                                    |
| Backend dependency        | None                                            |
| Build output              | ESM + CJS                                       |
| Type declarations         | `.d.ts`                                         |
| Documentation             | Complete                                        |
| CI                        | Passing                                         |

---

## 15. Initial Backlog (Archived)

### Foundation

- [x] Create GitHub repository `api-radar`.
- [x] Set up pnpm monorepo.
- [x] Set up TypeScript strict mode.
- [x] Configure tsup.
- [x] Configure Vitest.
- [x] Configure ESLint and Prettier.
- [x] Add MIT license.

### Core Engine

- [x] Implement `createRadar()`.
- [x] Implement lifecycle manager.
- [x] Implement event emitter.
- [x] Define `RadarRequest` interface.
- [x] Implement memory storage.
- [x] Implement public API.

### Browser Monitoring

- [x] Implement Fetch interceptor.
- [x] Implement XHR interceptor.
- [x] Implement request normalizer.
- [x] Implement duration tracking.
- [x] Implement interceptor restoration.

### Detection

- [x] Implement slow request detector.
- [x] Implement HTTP error detector.
- [x] Implement network error detector.
- [x] Implement duplicate detector.
- [x] Implement statistics engine.

### Release

- [x] Write professional README.
- [x] Set up GitHub Actions.
- [x] Configure NPM package metadata.
- [x] Test package installation in a clean project.
- [x] Publish initial `0.1.0` packages (Core and UI).

---

## 16. Release Strategy

`0.1.0` is the first public release of both Core and UI. Future versions are **not scheduled** and should not be inferred from the old implementation milestones. Select a scope from Section 12, add a Changeset for affected packages, and run the release gates before publishing. Follow [the release guide](docs/releasing.md).

---

## 17. Next Step (When Ready)

Review user feedback and choose **one** backlog slice; no delivery date is set. A reasonable first candidate is typed filtering over retained requests, because it complements the current bounded in-memory API without implying multi-day history. Define its semantics and privacy boundaries before coding.
