import { afterEach, describe, expect, it, vi } from 'vitest';
import { installBrowserFetch } from '../src/interceptors/fetch/browser';
import type { RadarRequestInput } from '../src/core/types';

const initialFetch = globalThis.fetch;
const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length) cleanups.pop()?.();
  globalThis.fetch = initialFetch;
  vi.restoreAllMocks();
});

function subscribe(record: (input: RadarRequestInput) => void): () => void {
  const stop = installBrowserFetch(record);
  cleanups.push(stop);
  return stop;
}

const tick = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('browser fetch interceptor', () => {
  it('patches once, forwards this and args, returns the identical promise and records terminal HTTP status', async () => {
    const response = new Response('body', { status: 404, headers: { 'x-test': 'yes' } });
    const promise = Promise.resolve(response);
    const native = vi.fn(function (this: unknown, ...args: unknown[]) {
      expect(this).toBe(globalThis);
      expect(args).toEqual(['https://example.test/path', { method: 'POST' }]);
      return promise;
    });
    globalThis.fetch = native as typeof fetch;
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = subscribe(first);
    const wrapper = globalThis.fetch;
    const stopSecond = subscribe(second);
    expect(globalThis.fetch).toBe(wrapper);

    const result = globalThis.fetch('https://example.test/path', { method: 'POST' });
    expect(result).toBe(promise);
    expect(await result).toBe(response);
    await tick();
    expect(native).toHaveBeenCalledTimes(1);
    for (const listener of [first, second]) {
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://example.test/path',
          method: 'POST',
          status: 404,
          type: 'http-error',
          responseHeaders: { 'x-test': 'yes', 'content-type': 'text/plain;charset=UTF-8' },
        }),
      );
      expect(listener.mock.calls[0]![0].duration).toBeGreaterThanOrEqual(0);
    }
    expect(response.bodyUsed).toBe(false);
    stopFirst();
    expect(globalThis.fetch).toBe(wrapper);
    stopSecond();
    expect(globalThis.fetch).toBe(native);
  });

  it('preserves rejection and reports abort via signal or AbortError', async () => {
    const controller = new AbortController();
    const error = new Error('offline');
    const native = vi.fn(() => Promise.reject(error));
    globalThis.fetch = native as typeof fetch;
    const record = vi.fn();
    subscribe(record);
    const result = globalThis.fetch('https://example.test', { signal: controller.signal });
    controller.abort();
    await expect(result).rejects.toBe(error);
    await tick();
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'aborted', aborted: true, status: null }),
    );
  });

  it('preserves synchronous throws despite recorder errors', () => {
    const error = new Error('sync');
    const native = vi.fn(() => {
      throw error;
    });
    globalThis.fetch = native as unknown as typeof fetch;
    const record = vi.fn(() => {
      throw new Error('recorder');
    });
    subscribe(record);
    expect(() => globalThis.fetch('https://example.test')).toThrow(error);
    expect(native).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'network-error', status: null }),
    );
  });

  it('does not clobber a later owner of fetch on teardown', () => {
    const native = vi.fn(() => Promise.resolve(new Response(null)));
    globalThis.fetch = native as typeof fetch;
    const stop = subscribe(vi.fn());
    const later = vi.fn() as unknown as typeof fetch;
    globalThis.fetch = later;
    stop();
    expect(globalThis.fetch).toBe(later);
  });
});
