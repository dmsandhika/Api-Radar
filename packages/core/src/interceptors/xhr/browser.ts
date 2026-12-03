import type { RadarRequestInput, RadarRequestType } from '../../core/types';

type Recorder = (input: RadarRequestInput) => void;

type XhrState = { method: string; url: string };
type XhrPrototype = XMLHttpRequest;

const subscribers = new Set<Recorder>();
const states = new WeakMap<XMLHttpRequest, XhrState>();
let patchedPrototype: XhrPrototype | undefined;
let originalOpen: XMLHttpRequest['open'] | undefined;
let originalSend: XMLHttpRequest['send'] | undefined;

function notify(input: RadarRequestInput): void {
  for (const record of [...subscribers]) {
    try {
      record(input);
    } catch {
      // Observability must not affect the application's XHR.
    }
  }
}

/** Shared browser XHR patch: listeners never replace application event handlers. */
export function installBrowserXhr(record: Recorder): () => void {
  if (typeof XMLHttpRequest === 'undefined') {
    return () => {};
  }

  subscribers.add(record);
  if (!patchedPrototype) {
    const prototype = XMLHttpRequest.prototype;
    const open = prototype.open;
    const send = prototype.send;

    // Preserve native overloads and calling context; only read the first two arguments.
    const wrappedOpen = function (
      this: XMLHttpRequest,
      ...args: Parameters<XMLHttpRequest['open']>
    ) {
      const result = Reflect.apply(open, this, args);
      states.set(this, { method: String(args[0]), url: String(args[1]) });
      return result;
    } as XMLHttpRequest['open'];

    const wrappedSend = function (
      this: XMLHttpRequest,
      ...args: Parameters<XMLHttpRequest['send']>
    ) {
      const state = states.get(this);
      if (!state) {
        return Reflect.apply(send, this, args);
      }

      const startedAt = Date.now();
      const start = performance.now();
      let outcome: RadarRequestType | undefined;
      let completed = false;
      const onAbort = () => {
        outcome = 'aborted';
      };
      const onError = () => {
        outcome = 'network-error';
      };
      const onTimeout = () => {
        outcome = 'network-error';
      };
      const onLoadEnd = () => {
        cleanup();
        if (completed) return;
        completed = true;
        const endedAt = Date.now();
        try {
          notify({
            method: state.method,
            url: state.url,
            status: this.status || null,
            startedAt,
            endedAt,
            duration: Math.max(0, performance.now() - start),
            ...(outcome ? { type: outcome } : {}),
          });
        } catch {
          // Metadata access must never affect the application's listeners.
        }
      };
      const cleanup = () => {
        this.removeEventListener('abort', onAbort);
        this.removeEventListener('error', onError);
        this.removeEventListener('timeout', onTimeout);
        this.removeEventListener('loadend', onLoadEnd);
      };

      this.addEventListener('abort', onAbort);
      this.addEventListener('error', onError);
      this.addEventListener('timeout', onTimeout);
      this.addEventListener('loadend', onLoadEnd);
      try {
        return Reflect.apply(send, this, args);
      } catch (error) {
        cleanup();
        throw error;
      }
    } as XMLHttpRequest['send'];

    openWrappers.set(prototype, wrappedOpen);
    sendWrappers.set(prototype, wrappedSend);
    prototype.open = wrappedOpen;
    prototype.send = wrappedSend;
    patchedPrototype = prototype;
    originalOpen = open;
    originalSend = send;
  }

  let removed = false;
  return () => {
    if (removed) return;
    removed = true;
    subscribers.delete(record);
    if (subscribers.size === 0 && patchedPrototype) {
      // Do not clobber third-party patches installed after ours.
      if (patchedPrototype.open === wrappedOpenFor(patchedPrototype)) {
        patchedPrototype.open = originalOpen!;
      }
      if (patchedPrototype.send === wrappedSendFor(patchedPrototype)) {
        patchedPrototype.send = originalSend!;
      }
      patchedPrototype = undefined;
      originalOpen = undefined;
      originalSend = undefined;
    }
  };
}

// Wrapper references are kept separately for safe restoration.
const openWrappers = new WeakMap<object, XMLHttpRequest['open']>();
const sendWrappers = new WeakMap<object, XMLHttpRequest['send']>();
function wrappedOpenFor(proto: object) {
  return openWrappers.get(proto);
}
function wrappedSendFor(proto: object) {
  return sendWrappers.get(proto);
}
