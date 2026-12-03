export type RadarAdapter = 'auto' | 'browser' | 'node';

export interface RadarOptions {
  enabled?: boolean;
  adapter?: RadarAdapter;

  monitor?: {
    fetch?: boolean;
    xhr?: boolean;
    nodeHttp?: boolean;
  };

  detection?: {
    slowRequestThreshold?: number;
    duplicateRequests?: boolean;
    duplicateWindowMs?: number;
    errors?: boolean;
  };

  storage?: {
    type?: 'memory';
    maxRequests?: number;
  };

  privacy?: {
    captureRequestBody?: boolean;
    captureResponseBody?: boolean;
    redactHeaders?: readonly string[];
    redactQueryParams?: readonly string[];
  };
}

export interface RadarConfig {
  readonly enabled: boolean;
  readonly adapter: RadarAdapter;

  readonly monitor: {
    readonly fetch: boolean;
    readonly xhr: boolean;
    readonly nodeHttp: boolean;
  };

  readonly detection: {
    readonly slowRequestThreshold: number;
    readonly duplicateRequests: boolean;
    readonly duplicateWindowMs: number;
    readonly errors: boolean;
  };

  readonly storage: {
    readonly type: 'memory';
    readonly maxRequests: number;
  };

  readonly privacy: {
    readonly captureRequestBody: boolean;
    readonly captureResponseBody: boolean;
    readonly redactHeaders: readonly string[];
    readonly redactQueryParams: readonly string[];
  };
}

export const DEFAULT_REDACT_HEADERS = ['authorization', 'cookie', 'set-cookie'] as const;

export const DEFAULT_MAX_REQUESTS = 500;
export const DEFAULT_SLOW_REQUEST_THRESHOLD = 1000;
export const DEFAULT_DUPLICATE_WINDOW_MS = 1000;

export function resolveConfig(options: RadarOptions = {}): RadarConfig {
  const maxRequests = options.storage?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  if (!Number.isInteger(maxRequests) || maxRequests < 1) {
    throw new RangeError('storage.maxRequests must be a positive integer.');
  }

  const slowRequestThreshold =
    options.detection?.slowRequestThreshold ?? DEFAULT_SLOW_REQUEST_THRESHOLD;
  if (!Number.isFinite(slowRequestThreshold) || slowRequestThreshold < 0) {
    throw new RangeError('detection.slowRequestThreshold must be a non-negative number.');
  }

  const duplicateWindowMs = options.detection?.duplicateWindowMs ?? DEFAULT_DUPLICATE_WINDOW_MS;
  if (!Number.isFinite(duplicateWindowMs) || duplicateWindowMs < 0) {
    throw new RangeError('detection.duplicateWindowMs must be a non-negative number.');
  }

  return {
    enabled: options.enabled ?? true,
    adapter: options.adapter ?? 'auto',
    monitor: {
      fetch: options.monitor?.fetch ?? true,
      xhr: options.monitor?.xhr ?? true,
      nodeHttp: options.monitor?.nodeHttp ?? true,
    },
    detection: {
      slowRequestThreshold,
      duplicateRequests: options.detection?.duplicateRequests ?? true,
      duplicateWindowMs,
      errors: options.detection?.errors ?? true,
    },
    storage: {
      type: 'memory',
      maxRequests,
    },
    privacy: {
      captureRequestBody: options.privacy?.captureRequestBody ?? false,
      captureResponseBody: options.privacy?.captureResponseBody ?? false,
      redactHeaders: [...(options.privacy?.redactHeaders ?? DEFAULT_REDACT_HEADERS)],
      redactQueryParams: [...(options.privacy?.redactQueryParams ?? [])],
    },
  };
}
