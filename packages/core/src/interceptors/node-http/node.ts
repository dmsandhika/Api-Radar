import http, { type ClientRequest, type IncomingMessage } from 'node:http';
import https from 'node:https';
import type { RadarRequestInput } from '../../core/types';

type Recorder = (input: RadarRequestInput) => void;
type Module = { request: typeof http.request; get: typeof http.get };
type Request = typeof http.request;
type Get = typeof http.get;

type Patch = {
  module: Module;
  request: Request;
  get: Get;
  wrappedRequest: Request;
  wrappedGet: Get;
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

function metadata(args: unknown[], secure: boolean): { method: string; url: string } {
  let url = '';
  let method = 'GET';
  try {
    const first = args[0];
    const options = (
      typeof first === 'object' && first !== null && !(first instanceof URL) ? first : args[1]
    ) as Record<string, unknown> | undefined;
    if (typeof first === 'string') url = first;
    else if (first instanceof URL) url = first.href;
    if (typeof options?.method === 'string') method = options.method;
    if (!url && options) {
      const protocol = String(options.protocol ?? (secure ? 'https:' : 'http:'));
      const host = String(options.hostname ?? options.host ?? 'localhost');
      const port = options.port ? `:${options.port}` : '';
      url = `${protocol}//${host}${port}${String(options.path ?? '/')}`;
    }
  } catch {
    // Ignore malformed getters and preserve the real request semantics.
  }
  return { method, url };
}

function observe(req: ClientRequest, args: unknown[], secure: boolean): ClientRequest {
  const { method, url } = metadata(args, secure);
  const startedAt = Date.now();
  const start = performance.now();
  let finished = false;
  let aborted = false;
  let responded = false;
  const complete = (status: number | null, type?: RadarRequestInput['type']) => {
    if (finished) return;
    finished = true;
    const endedAt = Date.now();
    notify({
      method: req.method || method,
      url,
      status,
      startedAt,
      endedAt,
      duration: Math.max(0, performance.now() - start),
      ...(type ? { type } : {}),
    });
  };
  try {
    req.once('response', (res: IncomingMessage) => {
      responded = true;
      complete(res.statusCode ?? null);
    });
    req.once('abort', () => {
      aborted = true;
      complete(null, 'aborted');
    });
    req.once('error', (error: Error) => {
      const cancelled =
        aborted ||
        error.name === 'AbortError' ||
        (error as NodeJS.ErrnoException).code === 'ABORT_ERR';
      complete(null, cancelled ? 'aborted' : 'network-error');
    });
    req.once('close', () => {
      if (!responded) complete(null, aborted ? 'aborted' : 'network-error');
    });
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
  } as Request;
  // Native get may call a private request reference; wrap get directly to ensure capture once.
  const wrappedGet = function (this: unknown, ...args: unknown[]) {
    const req = Reflect.apply(get, this, args) as ClientRequest;
    return observe(req, args, secure);
  } as Get;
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
