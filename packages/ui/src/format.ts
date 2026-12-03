import type { RadarRequestType } from '@dmsandhika/api-radar';

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '0 ms';
  }
  if (ms < 1) {
    return `${Math.round(ms * 100) / 100} ms`;
  }
  if (ms < 1000) {
    return `${Math.round(ms)} ms`;
  }
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(
    date.getMilliseconds(),
    3,
  )}`;
}

export function endpointOf(url: string): string {
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return url.split(/[?#]/, 1)[0] || '/';
  }
}

export function typeLabel(type: RadarRequestType): string {
  switch (type) {
    case 'success':
      return 'Success';
    case 'http-error':
      return 'HTTP error';
    case 'network-error':
      return 'Network error';
    case 'aborted':
      return 'Aborted';
  }
}

export function successRate(success: number, total: number): number {
  return total === 0 ? 0 : success / total;
}
