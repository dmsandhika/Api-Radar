import type { RadarRequest } from '../core/types';

/** A repeated method + URL within the time window (based on request start time). */
export function isDuplicateRequest(
  request: Pick<RadarRequest, 'method' | 'url' | 'startedAt'>,
  history: readonly RadarRequest[],
  windowMs: number,
): boolean {
  for (let index = history.length - 1; index >= 0; index--) {
    const previous = history[index];
    if (!previous) continue;
    if (
      previous.method === request.method &&
      previous.url === request.url &&
      Math.abs(request.startedAt - previous.startedAt) <= windowMs
    ) {
      return true;
    }
  }
  return false;
}
