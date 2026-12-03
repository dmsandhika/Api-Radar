import http from 'node:http';
import https from 'node:https';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRadar } from '../src/node';

const running: Array<ReturnType<typeof createRadar>> = [];
const servers: http.Server[] = [];
afterEach(async () => {
  for (const radar of running.splice(0)) radar.destroy();
  await Promise.all(
    servers
      .splice(0)
      .map((server) => new Promise<void>((resolve) => server.close(() => resolve()))),
  );
  vi.unstubAllGlobals();
});

async function serve(): Promise<string> {
  const server = http.createServer((req, res) => {
    if (req.url === '/slow') {
      setTimeout(() => {
        res.writeHead(200);
        res.end('slow');
      }, 250);
      return;
    }
    res.writeHead(req.url === '/error' ? 500 : 200, { 'x-demo': 'yes' });
    res.end('ok');
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing server address');
  return `http://127.0.0.1:${address.port}`;
}

function get(url: string, module: typeof http = http): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = module.get(url, (response) => {
      response.resume();
      response.on('end', () => resolve(response.statusCode ?? 0));
    });
    request.on('error', reject);
  });
}

describe('Node runtime adapter', () => {
  it('captures global fetch and node:http get/request exactly once', async () => {
    const base = await serve();
    const nativeFetch = globalThis.fetch;
    const nativeRequest = http.request;
    const nativeGet = http.get;
    const radar = createRadar();
    running.push(radar);
    radar.start();
    expect(globalThis.fetch).not.toBe(nativeFetch);
    expect(http.get).not.toBe(nativeGet);
    const response = await fetch(`${base}/ok`);
    expect(response.status).toBe(200);
    expect(await get(`${base}/error`)).toBe(500);
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(2));
    expect(radar.getErrors()).toHaveLength(1);
    const request = http.request(
      `${base}/ok`,
      { method: 'POST', headers: { Authorization: 'Bearer secret', 'X-Test': 'yes' } },
      (res) => res.resume(),
    );
    request.end();
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(3));
    const records = radar.getRequests().filter((item) => item.url.endsWith('/ok'));
    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({
      method: 'POST',
      type: 'success',
      requestHeaders: { Authorization: '[REDACTED]', 'X-Test': 'yes' },
      responseHeaders: { 'x-demo': 'yes' },
    });
    radar.stop();
    expect(globalThis.fetch).toBe(nativeFetch);
    expect(http.request).toBe(nativeRequest);
    expect(http.get).toBe(nativeGet);
  });

  it('keeps patches for the second Radar instance and restores on final stop', async () => {
    const base = await serve();
    const original = http.get;
    const one = createRadar();
    const two = createRadar();
    running.push(one, two);
    one.start();
    two.start();
    const wrapped = http.get;
    one.stop();
    expect(http.get).toBe(wrapped);
    await get(`${base}/ok`);
    await vi.waitFor(() => expect(two.getRequests()).toHaveLength(1));
    expect(one.getRequests()).toHaveLength(0);
    two.stop();
    expect(http.get).toBe(original);
  });

  it('captures network failures as network-error', async () => {
    const base = await serve();
    const radar = createRadar({ monitor: { fetch: false } });
    running.push(radar);
    radar.start();
    await expect(get(base.replace(/:\d+$/, ':1'))).rejects.toBeInstanceOf(Error);
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(1));
    expect(radar.getRequests()[0]?.type).toBe('network-error');
  });

  it('captures aborts and slow requests, and honors monitor flags', async () => {
    const base = await serve();
    const radar = createRadar({
      monitor: { fetch: false },
      detection: { slowRequestThreshold: 100 },
    });
    running.push(radar);
    radar.start();
    const controller = new AbortController();
    const request = http.request(`${base}/slow`, { signal: controller.signal }, (res) =>
      res.resume(),
    );
    request.on('error', () => {});
    controller.abort();
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(1));
    expect(radar.getRequests()[0]?.type).toBe('aborted');
    await get(`${base}/slow`);
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(2));
    expect(radar.getRequests()[1]?.isSlow).toBe(true);
  });

  it('patches HTTPS functions and restores them', () => {
    const request = https.request;
    const get = https.get;
    const radar = createRadar();
    running.push(radar);
    radar.start();
    expect(https.request).not.toBe(request);
    expect(https.get).not.toBe(get);
    radar.stop();
    expect(https.request).toBe(request);
    expect(https.get).toBe(get);
  });
});
