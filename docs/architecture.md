# Architecture

API Radar has a framework-agnostic Core package and an optional Lit dashboard. There is no backend or external telemetry pipeline in this repository.

```text
Application fetch / XMLHttpRequest / node:http(s)  ─┐
Custom transport -> radar.record(input)               ─┴─> Core normalization
                                                         -> header/URL redaction
                                                         -> classification + slow/duplicate flags
                                                         -> bounded memory storage
                                                         -> public queries + terminal events
                                                         -> optional dashboard (public API consumer)
```

## Runtime boundary

The default browser entrypoint (`packages/core/src/index.ts`) imports no Node built-ins. The Node conditional export and explicit `/node` entrypoint (`packages/core/src/node.ts`) register the synchronous HTTP(S) installer. `adapter: 'auto'` selects browser when both `window` and `document` are present, otherwise Node. Browser mode supports global Fetch and XHR; Node mode supports global Fetch and, with the Node entrypoint, `http.request/get` and `https.request/get`. Config flags can opt out of each interceptor. An unsupported/missing API may simply produce no records.

Adapters subscribe to shared runtime patches rather than each Radar instance replacing the same API independently. Starting and stopping instances adjusts subscriptions; the last subscriber restores originals only when its patch is still in place. This protects a later third-party patch from being overwritten. Instrumentation is observational: it must not trigger extra requests or consume application bodies. Fetch returns the original promise and reads response status/available headers only. The app remains responsible for reading its own response body. Other adapters have different metadata coverage; do not assume every record contains headers or sizes.

## Core boundary

`RadarImpl` manages lifecycle, normalization, redaction, storage and events. `record()` accepts completed request metadata from an adapter or a custom integration, rejects calls while stopped, and returns a normalized record. It uppercases methods, calculates non-negative duration, classifies terminal outcomes (unless type is supplied), redacts configured header names and query keys, and includes manually supplied bodies only with explicit privacy flags. There is no body sanitization; callers must sanitize any manually supplied content. Data is stored locally in a bounded in-memory queue (`maxRequests` defaults to 500), evicting oldest records.

A request is slow when its duration strictly exceeds the configured threshold. Duplicate detection checks the same method and **redacted full URL** against retained history within a start-time window, not the endpoint aggregate. Statistics and endpoint aggregates are computed from retained history rather than all historical traffic; latency percentiles use nearest rank. Endpoint aggregation groups method and pathname, ignoring origin and query string. Clearing history resets these derived views; `clear()` emits no event.

## Public consumer boundary

Core exports `createRadar`, its types/constants and methods for history, stats, events and manual recording. The optional UI imports only the public Core contract, subscribes to `'request'`, and re-reads snapshots for rendering. Assign a Radar instance to a `<radar-dashboard>` element's `radar` property. The UI does not install interceptors, own storage, or send telemetry. Its body preview displays only manually supplied opt-in bodies. Consult [API](api.md) and [configuration](configuration.md) before integrating.

## Safety and testing

Tests cover Core normalization, detection, privacy, lifecycle, adapters and dashboard behavior. The [vanilla smoke test](../examples/vanilla/README.md) exercises browser interception; browser automation/performance benchmarks remain separate quality work. Patches and observers are best-effort: avoid depending on them for application correctness, authorization or auditing. Prefer reducing sensitive URLs/headers at the source, and explicitly configure redaction before starting capture.
