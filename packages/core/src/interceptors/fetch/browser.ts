import type { RadarRequestInput, RadarRequestType } from '../../core/types';

type Recorder = (input: RadarRequestInput) => void;

// The adapter is installed only in browser mode by the manager. Keeping the
// subscribers here lets multiple Radar instances share a single fetch patch.
const subscribers = new Set<{ record: Recorder }>();
let originalFetch: typeof fetch | undefined;
let patchedFetch: typeof fetch | undefined;

function safeMetadata(
  input: RequestInfo | URL,
  init?: RequestInit,
): {
  method: string;
  url: string;
  signal: AbortSignal | null;
} {
  let method = 'GET';
  let url = '';
  let signal: AbortSignal | null = null;

  try {
    if (typeof input === 'string') url = input;
    else if (input instanceof URL) url = input.href;
    else {
      url = input.url;
      method = input.method;
      signal = input.signal;
    }
  } catch {
    // Metadata must never affect the application's request.
  }
  try {
    if (init?.method != null) method = init.method;
  } catch {
    // Ignore malformed or throwing metadata getters.
  }
  try {
    if (init?.signal != null) signal = init.signal;
  } catch {
    // Ignore malformed or throwing metadata getters.
  }
  return { method, url, signal };
}

function emit(input: RadarRequestInput): void {
  for (const subscriber of subscribers) {
    try {
      subscriber.record(input);
    } catch {
      // Recording is observational and cannot change fetch behavior.
    }
  }
}

function isAbort(error: unknown, signal: AbortSignal | null): boolean {
  try {
    return (
      signal?.aborted === true ||
      (typeof error === 'object' &&
        error !== null &&
        'name' in error &&
        error.name === 'AbortError')
    );
  } catch {
    return false;
  }
}

/** Installs a shared, observational browser fetch interceptor. */
export function installBrowserFetch(record: Recorder): () => void {
  const subscription = { record };
  subscribers.add(subscription);

  if (!patchedFetch && typeof globalThis.fetch === 'function') {
    const nativeFetch = globalThis.fetch;
    const wrapper = function (
      this: unknown,
      ...args: Parameters<typeof fetch>
    ): ReturnType<typeof fetch> {
      const startedAt = Date.now();
      let result: ReturnType<typeof fetch>;
      try {
        // Do not inspect or modify arguments before invoking fetch. In
        // particular, a Request body must not be read or cloned.
        result = Reflect.apply(nativeFetch, this, args) as ReturnType<typeof fetch>;
      } catch (error) {
        try {
          const { method, url, signal } = safeMetadata(args[0], args[1]);
          const endedAt = Date.now();
          const aborted = isAbort(error, signal);
          emit({
            method,
            url,
            startedAt,
            endedAt,
            duration: Math.max(0, endedAt - startedAt),
            status: null,
            type: aborted ? 'aborted' : 'network-error',
            aborted,
          });
        } catch {
          // Preserve the original synchronous exception.
        }
        throw error;
      }

      // Attach a separate observer chain and return the *original* promise.
      // Both handlers swallow observer failures, so the chain cannot reject.
      try {
        const { method, url, signal } = safeMetadata(args[0], args[1]);
        const finish = (
          type: RadarRequestType,
          status: number | null,
          aborted = false,
          response?: Response,
        ) => {
          try {
            const endedAt = Date.now();
            const record: RadarRequestInput = {
              method,
              url,
              startedAt,
              endedAt,
              duration: Math.max(0, endedAt - startedAt),
              status,
              type,
              aborted,
            };
            // Headers are optional: never touch the response body or clone it.
            if (response) {
              try {
                const headers: Record<string, string> = {};
                response.headers.forEach((value, key) => {
                  // Cookies are never recorded, mirroring the redaction
                  // guarantees of the rest of the library.
                  if (key.toLowerCase() !== 'set-cookie') headers[key] = value;
                });
                record.responseHeaders = headers;
              } catch {
                // Opaque responses and unusual header objects may be unreadable.
              }
            }
            emit(record);
          } catch {
            // Best-effort telemetry only.
          }
        };
        void result.then(
          (response) => {
            try {
              const status = response.status;
              finish(status >= 400 ? 'http-error' : 'success', status, false, response);
            } catch {
              finish('success', null);
            }
          },
          (error) => {
            finish(
              isAbort(error, signal) ? 'aborted' : 'network-error',
              null,
              isAbort(error, signal),
            );
          },
        );
      } catch {
        // Never replace the application's original promise.
      }
      return result;
    } as typeof fetch;

    try {
      globalThis.fetch = wrapper;
      originalFetch = nativeFetch;
      patchedFetch = wrapper;
    } catch {
      // A non-writable fetch is not interceptable; leave it untouched.
    }
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    subscribers.delete(subscription);
    if (subscribers.size === 0 && patchedFetch) {
      if (globalThis.fetch === patchedFetch) {
        try {
          globalThis.fetch = originalFetch!;
        } catch {
          // Another owner may have made the property non-writable.
        }
      }
      patchedFetch = undefined;
      originalFetch = undefined;
    }
  };
}
