import { describe, expect, it, vi } from 'vitest';
import { createRadar, type RadarRequestInput } from '../src/index';

const input = (overrides: Partial<RadarRequestInput> = {}): RadarRequestInput => ({
  method: 'get',
  url: '/api/items',
  status: 200,
  startedAt: 100,
  endedAt: 150,
  ...overrides,
});

describe('createRadar', () => {
  it('starts stopped, records only while running, and supports repeated start/stop', () => {
    const radar = createRadar();
    expect(radar.running).toBe(false);
    expect(radar.record(input())).toBeNull();
    radar.start();
    radar.start();
    expect(radar.running).toBe(true);
    expect(radar.record(input())).toMatchObject({ method: 'GET', duration: 50, type: 'success' });
    radar.stop();
    radar.stop();
    expect(radar.record(input())).toBeNull();
    radar.start();
    expect(radar.getRequests()).toHaveLength(1);
    radar.record(input());
    expect(radar.getRequests()).toHaveLength(2);
  });

  it('honors enabled: false', () => {
    const radar = createRadar({ enabled: false });
    radar.start();
    expect(radar.running).toBe(false);
    expect(radar.record(input())).toBeNull();
  });

  it('normalizes status, duration, and generates distinct IDs', () => {
    const radar = createRadar();
    radar.start();
    const first = radar.record(input({ method: ' post ', duration: 20 }));
    const second = radar.record(input({ status: 500, endedAt: 90 }));
    expect(first?.method).toBe('POST');
    expect(first?.duration).toBe(20);
    expect(second?.duration).toBe(0);
    expect(second?.type).toBe('http-error');
    expect(first?.id).toBeTruthy();
    expect(first?.id).not.toBe(second?.id);
  });

  it('classifies HTTP failures, network errors, and aborts separately', () => {
    const radar = createRadar();
    radar.start();
    expect(radar.record(input({ status: 404 }))?.type).toBe('http-error');
    expect(radar.record(input({ status: null }))?.type).toBe('network-error');
    expect(radar.record(input({ status: 0, aborted: true }))?.type).toBe('aborted');
    expect(radar.getErrors()).toHaveLength(2);
  });

  it('redacts headers and configured query parameters before storage or emission', () => {
    const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });
    const listener = vi.fn();
    radar.on('request', listener);
    radar.start();
    const headers = { AUTHORIZATION: 'Bearer secret', 'X-Trace': 'safe' };
    const request = radar.record(
      input({
        url: '/api?token=secret&view=all#section',
        requestHeaders: headers,
        responseHeaders: { 'Set-Cookie': 'session=secret' },
      }),
    );
    expect(request?.url).not.toContain('secret');
    expect(request?.url).toContain('view=all');
    expect(request?.requestHeaders).toEqual({ AUTHORIZATION: '[REDACTED]', 'X-Trace': 'safe' });
    expect(request?.responseHeaders?.['Set-Cookie']).toBe('[REDACTED]');
    expect(headers.AUTHORIZATION).toBe('Bearer secret');
    expect(radar.getRequests()[0]).toEqual(request);
    expect(listener).toHaveBeenCalledWith(request);
  });

  it('limits history, returns a copy, and clears it without stopping', () => {
    const radar = createRadar({ storage: { maxRequests: 2 } });
    radar.start();
    radar.record(input({ id: '1' }));
    radar.record(input({ id: '2' }));
    radar.record(input({ id: '3' }));
    const requests = radar.getRequests();
    expect(requests.map((request) => request.id)).toEqual(['2', '3']);
    requests.pop();
    expect(radar.getRequests()).toHaveLength(2);
    radar.clear();
    expect(radar.getRequests()).toHaveLength(0);
    expect(radar.running).toBe(true);
  });

  it('computes stats from bounded history and filters slow/errors', () => {
    const radar = createRadar({ detection: { slowRequestThreshold: 100 } });
    radar.start();
    expect(radar.getStats()).toMatchObject({ total: 0, averageDuration: 0 });
    radar.record(input({ url: '/api/a', duration: 100 }));
    radar.record(input({ url: '/api/b', status: 500, duration: 200 }));
    radar.record(input({ url: '/api/c', status: null, duration: 300 }));
    radar.record(input({ url: '/api/d', status: 0, aborted: true, duration: 400 }));
    expect(radar.getSlowRequests()).toHaveLength(3);
    expect(radar.getErrors()).toHaveLength(2);
    expect(radar.getStats()).toEqual({
      total: 4,
      success: 1,
      httpError: 1,
      networkError: 1,
      aborted: 1,
      slow: 3,
      duplicates: 0,
      averageDuration: 250,
      p50: 200,
      p95: 400,
      p99: 400,
    });
  });

  it('emits typed events, allows unsubscription, and removes listeners on destroy', () => {
    const radar = createRadar({ detection: { slowRequestThreshold: 10 } });
    const requestHandler = vi.fn();
    const slowHandler = vi.fn();
    const errorHandler = vi.fn();
    const unsubscribe = radar.on('request', requestHandler);
    radar.on('slow-request', slowHandler);
    radar.on('http-error', errorHandler);
    radar.start();
    radar.record(input({ status: 500 }));
    expect(requestHandler).toHaveBeenCalledTimes(1);
    expect(slowHandler).toHaveBeenCalledTimes(1);
    expect(errorHandler).toHaveBeenCalledTimes(1);
    unsubscribe();
    radar.off('slow-request', slowHandler);
    radar.record(input());
    expect(requestHandler).toHaveBeenCalledTimes(1);
    expect(slowHandler).toHaveBeenCalledTimes(1);
    radar.destroy();
    radar.destroy();
    expect(radar.running).toBe(false);
    expect(radar.getRequests()).toHaveLength(0);
    expect(radar.record(input())).toBeNull();
    expect(() => radar.start()).toThrow('destroyed');
  });

  it('isolates failing listeners', () => {
    const radar = createRadar();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const next = vi.fn();
    radar.on('request', () => {
      throw new Error('listener failed');
    });
    radar.on('request', next);
    radar.start();
    expect(() => radar.record(input())).not.toThrow();
    expect(next).toHaveBeenCalledTimes(1);
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });

  it('detects repeated method and URL within the configured window', () => {
    const radar = createRadar({ detection: { duplicateWindowMs: 500 } });
    radar.start();
    expect(radar.record(input({ startedAt: 1000 }))?.isDuplicate).toBe(false);
    expect(radar.record(input({ startedAt: 1500 }))?.isDuplicate).toBe(true);
    expect(radar.record(input({ startedAt: 1501, method: 'POST' }))?.isDuplicate).toBe(false);
    expect(radar.record(input({ startedAt: 1501, url: '/other' }))?.isDuplicate).toBe(false);
    expect(radar.getStats().duplicates).toBe(1);
    radar.clear();
    expect(radar.record(input({ startedAt: 1502 }))?.isDuplicate).toBe(false);
  });

  it('compares redacted URLs and honors disabled duplicate detection', () => {
    const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });
    radar.start();
    radar.record(input({ url: '/api?token=one' }));
    expect(radar.record(input({ url: '/api?token=two' }))?.isDuplicate).toBe(true);
    const disabled = createRadar({ detection: { duplicateRequests: false } });
    disabled.start();
    disabled.record(input());
    expect(disabled.record(input())?.isDuplicate).toBe(false);
    expect(disabled.getStats().duplicates).toBe(0);
  });

  it('aggregates endpoint stats from bounded history', () => {
    const radar = createRadar({ storage: { maxRequests: 2 } });
    radar.start();
    radar.record(input({ url: '/old', duration: 50 }));
    radar.record(input({ url: '/items?a=1', duration: 100 }));
    radar.record(input({ url: '/items?a=2', status: 500, duration: 300 }));
    expect(radar.getEndpointStats()).toEqual([
      {
        method: 'GET',
        endpoint: '/items',
        total: 2,
        errors: 1,
        averageDuration: 200,
        p50: 100,
        p95: 300,
        p99: 300,
      },
    ]);
  });

  it('drops bodies by default and only retains them when explicitly enabled', () => {
    const standard = createRadar();
    standard.start();
    const dropped = standard.record(input({ requestBody: 'secret', responseBody: 'secret' }));
    expect(dropped?.requestBody).toBeUndefined();
    expect(dropped?.responseBody).toBeUndefined();

    const optedIn = createRadar({
      privacy: { captureRequestBody: true, captureResponseBody: true },
    });
    optedIn.start();
    const captured = optedIn.record(input({ requestBody: '{"a":1}', responseBody: '{"b":2}' }));
    expect(captured?.requestBody).toBe('{"a":1}');
    expect(captured?.responseBody).toBe('{"b":2}');
  });

  it('validates storage capacity and slow threshold', () => {
    expect(() => createRadar({ storage: { maxRequests: 0 } })).toThrow(RangeError);
    expect(() => createRadar({ storage: { maxRequests: 1.5 } })).toThrow(RangeError);
    expect(() => createRadar({ detection: { slowRequestThreshold: -1 } })).toThrow(RangeError);
    expect(() => createRadar({ detection: { duplicateWindowMs: -1 } })).toThrow(RangeError);
  });
});
