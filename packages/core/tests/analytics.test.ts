import { describe, expect, it } from 'vitest';
import type { RadarRequest } from '../src/core/types';
import { aggregateEndpoints, calculateLatencyStats } from '../src/engine/analytics';

function request(duration: number, overrides: Partial<RadarRequest> = {}): RadarRequest {
  return {
    id: String(duration),
    method: 'GET',
    url: '/items',
    status: 200,
    duration,
    startedAt: 0,
    endedAt: duration,
    type: 'success',
    isSlow: false,
    isDuplicate: false,
    ...overrides,
  };
}

describe('calculateLatencyStats', () => {
  it('returns zeros for empty input and the value for a singleton', () => {
    expect(calculateLatencyStats([])).toEqual({ p50: 0, p95: 0, p99: 0 });
    expect(calculateLatencyStats([request(7)])).toEqual({ p50: 7, p95: 7, p99: 7 });
  });

  it('uses nearest-rank boundaries, sorted numerically, without mutating input', () => {
    const requests = Object.freeze([request(100), request(1), request(20), request(3)]);
    expect(calculateLatencyStats(requests)).toEqual({ p50: 3, p95: 100, p99: 100 });
    expect(requests.map((item) => item.duration)).toEqual([100, 1, 20, 3]);

    const hundred = Array.from({ length: 100 }, (_, index) => request(100 - index));
    expect(calculateLatencyStats(hundred)).toEqual({ p50: 50, p95: 95, p99: 99 });
  });
});

describe('aggregateEndpoints', () => {
  it('returns no groups for empty input', () => {
    expect(aggregateEndpoints([])).toEqual([]);
  });

  it('groups by method and pathname, counts errors, and sorts deterministically', () => {
    const requests = Object.freeze([
      request(30, { method: 'POST', url: 'https://one.test/items?token=x', type: 'http-error' }),
      request(10, { method: 'GET', url: 'https://one.test/items?page=1#top' }),
      request(20, { method: 'GET', url: 'https://two.test/items?page=2', type: 'network-error' }),
      request(40, { method: 'GET', url: '/items#bottom', type: 'aborted' }),
      request(5, { method: 'GET', url: '/about?x=1' }),
    ]);

    expect(aggregateEndpoints(requests)).toEqual([
      {
        method: 'GET',
        endpoint: '/about',
        total: 1,
        errors: 0,
        averageDuration: 5,
        p50: 5,
        p95: 5,
        p99: 5,
      },
      {
        method: 'GET',
        endpoint: '/items',
        total: 3,
        errors: 1,
        averageDuration: 70 / 3,
        p50: 20,
        p95: 40,
        p99: 40,
      },
      {
        method: 'POST',
        endpoint: '/items',
        total: 1,
        errors: 1,
        averageDuration: 30,
        p50: 30,
        p95: 30,
        p99: 30,
      },
    ]);
    expect(requests.map((item) => item.duration)).toEqual([30, 10, 20, 40, 5]);
  });
});
