import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRadar } from '../src/index';

class FakeXhr extends EventTarget {
  status = 0;
  open(_method: string, _url: string): void {}
  send(): void {}
  complete(status: number, outcome = 'load'): void {
    this.status = status;
    this.dispatchEvent(new Event(outcome));
    this.dispatchEvent(new Event('loadend'));
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('browser lifecycle integration', () => {
  it('captures Fetch and XHR automatically, stops safely and restarts', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const nativeFetch = vi.fn(async () => new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', nativeFetch);
    const nativeOpen = FakeXhr.prototype.open;
    const nativeSend = FakeXhr.prototype.send;
    const radar = createRadar();
    radar.start();
    const response = await fetch('/api');
    await vi.waitFor(() => expect(radar.getRequests()).toHaveLength(1));
    expect(response.status).toBe(200);
    expect(nativeFetch).toHaveBeenCalledTimes(1);
    const xhr = new FakeXhr();
    xhr.open('POST', '/items');
    xhr.send();
    xhr.complete(404);
    expect(radar.getRequests()).toHaveLength(2);
    expect(radar.getErrors()[0]).toMatchObject({ method: 'POST', type: 'http-error' });
    radar.stop();
    expect(globalThis.fetch).toBe(nativeFetch);
    expect(FakeXhr.prototype.open).toBe(nativeOpen);
    expect(FakeXhr.prototype.send).toBe(nativeSend);
    radar.start();
    radar.destroy();
    expect(globalThis.fetch).toBe(nativeFetch);
  });

  it('shares global patches across Radar instances without double wrapping', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const nativeFetch = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', nativeFetch);
    const first = createRadar();
    const second = createRadar();
    first.start();
    const patched = globalThis.fetch;
    second.start();
    expect(globalThis.fetch).toBe(patched);
    first.stop();
    expect(globalThis.fetch).toBe(patched);
    await fetch('/ping');
    await vi.waitFor(() => expect(second.getRequests()).toHaveLength(1));
    expect(first.getRequests()).toHaveLength(0);
    second.destroy();
    expect(globalThis.fetch).toBe(nativeFetch);
    expect(nativeFetch).toHaveBeenCalledTimes(1);
  });

  it('selects Node Fetch when browser globals are absent', () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    const nativeFetch = globalThis.fetch;
    const radar = createRadar();
    radar.start();
    expect(globalThis.fetch).not.toBe(nativeFetch);
    radar.destroy();
    expect(globalThis.fetch).toBe(nativeFetch);
  });
});
