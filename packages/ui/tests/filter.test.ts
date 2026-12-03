import { describe, expect, it } from 'vitest';
import type { RadarRequest } from '@dmsandhika/api-radar';
import { filterRequests } from '../src/filter';
import { endpointOf, formatDuration, successRate, typeLabel } from '../src/format';

const request = (overrides: Partial<RadarRequest> = {}): RadarRequest => ({
  id: Math.random().toString(36),
  method: 'GET',
  url: '/api/items',
  status: 200,
  duration: 12,
  startedAt: 100,
  endedAt: 112,
  type: 'success',
  isSlow: false,
  isDuplicate: false,
  ...overrides,
});

describe('filterRequests', () => {
  const requests = [
    request({ id: 'a', url: '/api/items?page=1' }),
    request({ id: 'b', method: 'POST', url: '/api/items', status: 500, type: 'http-error' }),
    request({ id: 'c', url: '/api/slow', duration: 900, isSlow: true }),
    request({ id: 'd', url: '/api/items?page=2', isDuplicate: true }),
  ];

  it('returns every request for an empty filter', () => {
    expect(filterRequests(requests)).toHaveLength(4);
  });

  it('filters by type, slow, duplicates, and search text', () => {
    expect(filterRequests(requests, { type: 'http-error' }).map((item) => item.id)).toEqual(['b']);
    expect(filterRequests(requests, { slowOnly: true }).map((item) => item.id)).toEqual(['c']);
    expect(filterRequests(requests, { duplicatesOnly: true }).map((item) => item.id)).toEqual([
      'd',
    ]);
    expect(filterRequests(requests, { search: 'post' }).map((item) => item.id)).toEqual(['b']);
    expect(filterRequests(requests, { search: '500' }).map((item) => item.id)).toEqual(['b']);
    expect(filterRequests(requests, { search: 'missing' })).toHaveLength(0);
  });

  it('combines filters', () => {
    expect(
      filterRequests(requests, { type: 'success', search: 'items', duplicatesOnly: true }).map(
        (item) => item.id,
      ),
    ).toEqual(['d']);
  });
});

describe('format helpers', () => {
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0 ms');
    expect(formatDuration(0.5)).toBe('0.5 ms');
    expect(formatDuration(12.4)).toBe('12 ms');
    expect(formatDuration(1250)).toBe('1.25 s');
  });

  it('extracts endpoints and labels types', () => {
    expect(endpointOf('https://api.test/items?page=1#top')).toBe('/items');
    expect(endpointOf('/relative?x=1')).toBe('/relative');
    expect(typeLabel('success')).toBe('Success');
    expect(typeLabel('http-error')).toBe('HTTP error');
    expect(typeLabel('network-error')).toBe('Network error');
    expect(typeLabel('aborted')).toBe('Aborted');
  });

  it('calculates success rate safely', () => {
    expect(successRate(0, 0)).toBe(0);
    expect(successRate(3, 4)).toBe(0.75);
  });
});
