import { afterEach, describe, expect, it, vi } from 'vitest';
import { installBrowserXhr } from '../src/interceptors/xhr/browser';
import type { RadarRequestInput } from '../src/core/types';

class FakeXhr extends EventTarget {
  status = 0;
  method = '';
  url = '';
  calls = 0;
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send() {
    this.calls++;
  }
  complete(status: number, event = 'load') {
    this.status = status;
    this.dispatchEvent(new Event(event));
    this.dispatchEvent(new Event('loadend'));
  }
}

const originalXhr = globalThis.XMLHttpRequest;
afterEach(() => {
  vi.stubGlobal('XMLHttpRequest', originalXhr);
  vi.unstubAllGlobals();
});

describe('browser XHR patch', () => {
  it('records success, HTTP errors, network errors and abort without changing handlers', () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const records: RadarRequestInput[] = [];
    const originalOpen = FakeXhr.prototype.open;
    const originalSend = FakeXhr.prototype.send;
    const off = installBrowserXhr((record) => records.push(record));
    const xhr = new FakeXhr();
    const handler = vi.fn();
    xhr.addEventListener('loadend', handler);
    xhr.open('GET', '/api');
    xhr.send();
    xhr.complete(500);
    expect(xhr.calls).toBe(1);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(records[0]).toMatchObject({ method: 'GET', url: '/api', status: 500 });
    expect(records[0]?.duration).toBeGreaterThanOrEqual(0);
    xhr.open('POST', '/other');
    xhr.send();
    xhr.complete(0, 'abort');
    expect(records[1]).toMatchObject({ type: 'aborted', status: null });
    off();
    expect(FakeXhr.prototype.open).toBe(originalOpen);
    expect(FakeXhr.prototype.send).toBe(originalSend);
  });

  it('keeps patch until last subscriber leaves', () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const original = FakeXhr.prototype.send;
    const one = vi.fn();
    const two = vi.fn();
    const offOne = installBrowserXhr(one);
    const offTwo = installBrowserXhr(two);
    const xhr = new FakeXhr();
    xhr.open('GET', '/');
    xhr.send();
    xhr.complete(200);
    offOne();
    expect(FakeXhr.prototype.send).not.toBe(original);
    expect(one).toHaveBeenCalledOnce();
    expect(two).toHaveBeenCalledOnce();
    offTwo();
    expect(FakeXhr.prototype.send).toBe(original);
  });
});
