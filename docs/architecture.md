# Architecture

## High-level flow

```text
Application
  -> Runtime Adapter
  -> Request Normalizer
  -> Privacy Redactor
  -> Detection / Analytics Engine
  -> Storage
  -> Public API + Events
  -> Optional UI
```

## Boundaries

- Core owns instrumentation, normalized request records, detection, storage interfaces, and events.
- Runtime adapters isolate browser and Node.js differences.
- UI is an optional consumer of Core's public API.
- No external telemetry is sent by default.

## Instrumentation safety

Instrumentation must preserve original request semantics, avoid duplicate network calls, avoid consuming application response bodies, and support safe teardown.
