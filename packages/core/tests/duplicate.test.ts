import { describe, expect, it } from 'vitest';
import type { RadarRequest } from '../src/core/types';
import { isDuplicateRequest } from '../src/detectors/duplicate';

const request = (overrides: Partial<RadarRequest> = {}): RadarRequest => ({
  id: '1',
  method: 'GET',
  url: '/api/items',
  status: 200,
  duration: 10,
  startedAt: 1000,
  endedAt: 1010,
  type: 'success',
  isSlow: false,
  isDuplicate: false,
  ...overrides,
});

describe('isDuplicateRequest', () => {
  it('matches the same method and URL inside the window', () => {
    const history = [request({ id: 'a', startedAt: 1000 })];
    expect(isDuplicateRequest(request({ startedAt: 1300 }), history, 500)).toBe(true);
    expect(isDuplicateRequest(request({ startedAt: 1500 }), history, 500)).toBe(true);
  });

  it('ignores different methods, URLs, and expired history', () => {
    const history = [request({ id: 'a', startedAt: 1000 })];
    expect(isDuplicateRequest(request({ method: 'POST', startedAt: 1100 }), history, 500)).toBe(
      false,
    );
    expect(isDuplicateRequest(request({ url: '/api/other', startedAt: 1100 }), history, 500)).toBe(
      false,
    );
    expect(isDuplicateRequest(request({ startedAt: 1501 }), history, 500)).toBe(false);
    expect(isDuplicateRequest(request(), [], 500)).toBe(false);
  });
});
