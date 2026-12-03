import type { RadarRequest } from '../core/types';

export interface LatencyStats {
  p50: number;
  p95: number;
  p99: number;
}

export interface EndpointStats extends LatencyStats {
  method: string;
  endpoint: string;
  total: number;
  errors: number;
  averageDuration: number;
}

/** Nearest-rank percentiles: rank = ceil(percentile * count), with no interpolation. */
export function calculateLatencyStats(requests: readonly RadarRequest[]): LatencyStats {
  if (requests.length === 0) return { p50: 0, p95: 0, p99: 0 };

  const durations = requests.map((request) => request.duration).sort((a, b) => a - b);
  const percentile = (fraction: number): number =>
    durations[Math.ceil(fraction * durations.length) - 1]!;

  return { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) };
}

function pathname(url: string): string {
  // A fixed base also handles relative URLs without including an origin in the group key.
  // Preserve a usable path for malformed URLs rather than dropping the request.
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return url.split(/[?#]/, 1)[0] || '/';
  }
}

/** Group requests by method and pathname, ignoring origin, query, and fragment. */
export function aggregateEndpoints(requests: readonly RadarRequest[]): EndpointStats[] {
  const groups = new Map<string, Map<string, RadarRequest[]>>();

  for (const request of requests) {
    const endpoint = pathname(request.url);
    let byEndpoint = groups.get(request.method);
    if (!byEndpoint) {
      byEndpoint = new Map();
      groups.set(request.method, byEndpoint);
    }
    let group = byEndpoint.get(endpoint);
    if (!group) {
      group = [];
      byEndpoint.set(endpoint, group);
    }
    group.push(request);
  }

  const result: EndpointStats[] = [];
  for (const [method, endpoints] of groups) {
    for (const [endpoint, group] of endpoints) {
      result.push({
        method,
        endpoint,
        total: group.length,
        errors: group.filter(
          (request) => request.type === 'http-error' || request.type === 'network-error',
        ).length,
        averageDuration: group.reduce((sum, request) => sum + request.duration, 0) / group.length,
        ...calculateLatencyStats(group),
      });
    }
  }

  return result.sort((a, b) =>
    a.method < b.method
      ? -1
      : a.method > b.method
        ? 1
        : a.endpoint < b.endpoint
          ? -1
          : a.endpoint > b.endpoint
            ? 1
            : 0,
  );
}
