export type RadarRequestType = 'success' | 'http-error' | 'network-error' | 'aborted';

/**
 * Normalized request record produced by every runtime adapter.
 * Sensitive values are redacted before a request reaches storage or events.
 */
export interface RadarRequest {
  id: string;
  method: string;
  url: string;
  status: number | null;
  duration: number;
  startedAt: number;
  endedAt: number | null;
  requestSize?: number;
  responseSize?: number;
  type: RadarRequestType;
  isSlow: boolean;
  isDuplicate: boolean;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: string;
  responseBody?: string;
}

/**
 * Raw request data supplied by runtime adapters.
 * The Core engine normalizes, redacts, and stores it.
 */
export interface RadarRequestInput {
  id?: string;
  method: string;
  url: string;
  status?: number | null;
  duration?: number;
  startedAt: number;
  endedAt?: number | null;
  requestSize?: number;
  responseSize?: number;
  type?: RadarRequestType;
  aborted?: boolean;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: string;
  responseBody?: string;
}

export type RadarEventMap = {
  request: RadarRequest;
  'slow-request': RadarRequest;
  'http-error': RadarRequest;
  'network-error': RadarRequest;
  aborted: RadarRequest;
};

export type RadarEventName = keyof RadarEventMap;

export type RadarEventHandler<K extends RadarEventName> = (request: RadarEventMap[K]) => void;

export interface RadarStats {
  total: number;
  success: number;
  httpError: number;
  networkError: number;
  aborted: number;
  slow: number;
  duplicates: number;
  averageDuration: number;
  p50: number;
  p95: number;
  p99: number;
}
