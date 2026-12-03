import http, { type ClientRequest, type IncomingMessage } from 'node:http';
import https from 'node:https';
import type { RadarRequestInput } from '../../core/types';

type Recorder = (input: RadarRequestInput) => void;
type Module = { request: typeof http.request; get: typeof http.get };

type Patch = {
  module: Module;
  request: typeof http.request;
  get: typeof http.get;
  wrappedRequest: typeof http.request;
  wrappedGet: typeof http.get;
};

type RequestInfo = {
  method: string;
  url: string;
  requestHeaders?: Record<string, string>;
};

const subscribers = new Set<Recorder>();
const patches: Patch[] = [];

function notify(input: RadarRequestInput): void {
  for (const subscriber of [...subscribers]) {
    try {
      subscriber(input);
    } catch {
      // Telemetry cannot affect the application's request.
    }
  }
}

function toHeaderRecord(headers: unknown): Record<string, string> | undefined {
  if (typeof headers !== 'object' || headers === null) {
    return undefined;
  }

  const record: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined) {
      continue;
    }
    record[name] = Array.isArray(value) ? value.join(', ') : String(value);
  }

  return Object.keys(record).length === 0 ? undefined : record;
}

function withoutCredentials(url: URL): string {
  url.username = '';
  url.password = '';
  return url.href;
}

function urlFromInput(input: string | URL, secure: boolean): string {
  try {
    const protocol = secure ? 'https:' : 'http:';
    const url =
      input instanceof URL ? new URL(input.href) : new URL(input, `${protocol}//localhost`);
    return withoutCredentials(url);
  } catch {
    return typeof input === 'string' ? input : input.href;
  }
}

function urlFromOptions(options: Record<string, unknown>, secure: boolean): string {
  const protocol = String(options.protocol ?? (secure ? 'https:' : 'http:'));
  let authority = String(options.hostname ?? options.host ?? 'localhost');
  const port = options.port === undefined ? '' : String(options.port);
  const colonCount = (authority.match(/:/g) ?? []).length;

  if (!authority.startsWith('[') && colonCount > 1) {
    authority = `[${authority}]`;
  }
  if (port && !authority.endsWith(`:${port}`)) {
    authority += `:${port}`;
  }

  return `${protocol}//${authority}${String(options.path ?? '/')}`;
}

function metadata(args: unknown[], secure: boolean): RequestInfo {
  let method = 'GET';
  let url = '';
  let requestHeaders: Record<string, string> | undefined;

  try {
    const first = args[0];
    const options = (
      typeof first === 'object' && first !== null && !(first instanceof URL) ? first : args[1]
    ) as Record<string, unknown> | undefined;

    if (typeof first === 'string' || first instanceof URL) {
      url = urlFromInput(first, secure);
    } else if (first && typeof first === 'object') {
      url = urlFromOptions(first as Record<string, unknown>, secure);
    }

    if (typeof options?.method === 'string') {
      method = options.method;
    }
    if (options?.headers !== undefined) {
      requestHeaders = toHeaderRecord(options.headers);
    }
  } catch {
    // Ignore malformed getters and preserve the real request semantics.
  }

  return { method, url, ...(requestHeaders === undefined ? {} : { requestHeaders }) };
}

function observe(req: ClientRequest, args: unknown[], secure: boolean): ClientRequest {
  const info = metadata(args, secure);
  const startedAt = Date.now();
  const start = performance.now();
  let finished = false;
  let aborted = false;
  let responded = false;

  const cleanup = () => {
    req.off('response', onResponse);
    req.off('error', onError);
    req.off('abort', onAbort);
    req.off('close', onClose);
  };

  const complete = (
    status: number | null,
    type?: RadarRequestInput['type'],
    responseHeaders?: Record<string, string>,
  ) => {
    if (finished) {
      return;
    }
    finished = true;
    cleanup();

    const endedAt = Date.now();
    notify({
      method: req.method || info.method,
      url: info.url,
      status,
      startedAt,
      endedAt,
      duration: Math.max(0, performance.now() - start),
      ...(type === undefined ? {} : { type }),
      ...(info.requestHeaders === undefined ? {} : { requestHeaders: info.requestHeaders }),
      ...(responseHeaders === undefined ? {} : { responseHeaders }),
    });
  };

  const onResponse = (response: IncomingMessage) => {
    responded = true;
    complete(response.statusCode ?? null, undefined, toHeaderRecord(response.headers));
  };

  const onError = (error: Error) => {
    const observerOnly = req.listenerCount('error') === 1;
    const cancelled =
      aborted ||
      error.name === 'AbortError' ||
      (error as NodeJS.ErrnoException).code === 'ABORT_ERR';

    complete(null, cancelled ? 'aborted' : 'network-error');

    // Preserve Node's default crash behavior when the application has no listener.
    if (observerOnly) {
      queueMicrotask(() => {
        throw error;
      });
    }
  };

  const onAbort = () => {
    aborted = true;
    complete(null, 'aborted');
  };

  const onClose = () => {
    if (responded) {
      return;
    }
    complete(null, aborted || req.destroyed ? 'aborted' : 'network-error');
  };

  try {
    req.once('response', onResponse);
    req.on('error', onError);
    req.once('abort', onAbort);
    req.once('close', onClose);
  } catch {
    // Never throw while observing a native ClientRequest.
  }

  return req;
}

function patch(module: Module, secure: boolean): Patch {
  const request = module.request;
  const get = module.get;

  const wrappedRequest = function (this: unknown, ...args: unknown[]) {
    const req = Reflect.apply(request, this, args) as ClientRequest;
    return observe(req, args, secure);
  } as typeof http.request;

  // Native get may call a private request reference; wrap get directly to capture once.
  const wrappedGet = function (this: unknown, ...args: unknown[]) {
    const req = Reflect.apply(get, this, args) as ClientRequest;
    return observe(req, args, secure);
  } as typeof http.get;

  module.request = wrappedRequest;
  module.get = wrappedGet;

  return { module, request, get, wrappedRequest, wrappedGet };
}

/** Patches node:http(s).request/get once; preserves ClientRequest and native callbacks. */
export function installNodeHttp(record: Recorder): () => void {
  subscribers.add(record);

  if (patches.length === 0) {
    try {
      patches.push(patch(http, false), patch(https, true));
    } catch (error) {
      for (const item of patches.splice(0)) {
        if (item.module.request === item.wrappedRequest) item.module.request = item.request;
        if (item.module.get === item.wrappedGet) item.module.get = item.get;
      }
      subscribers.delete(record);
      throw error;
    }
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    subscribers.delete(record);

    if (subscribers.size === 0) {
      for (const item of patches.splice(0)) {
        if (item.module.request === item.wrappedRequest) item.module.request = item.request;
        if (item.module.get === item.wrappedGet) item.module.get = item.get;
      }
    }
  };
}
