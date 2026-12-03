import type { RadarRequestType } from '../core/types';

/**
 * Classifies a terminal request.
 *
 * HTTP 4xx/5xx responses are HTTP errors, not network errors.
 * Aborted requests take precedence over any inferred classification.
 */
export function classifyRequest(status: number | null, aborted = false): RadarRequestType {
  if (aborted) {
    return 'aborted';
  }

  if (status === null || status === 0) {
    return 'network-error';
  }

  if (status >= 400) {
    return 'http-error';
  }

  return 'success';
}
