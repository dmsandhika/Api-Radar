export const REDACTED_VALUE = '[REDACTED]';

/**
 * Returns a new header map with sensitive header values replaced.
 * Header matching is case-insensitive and the input is never mutated.
 */
export function redactHeaders(
  headers: Record<string, string> | undefined,
  redactHeaderNames: readonly string[],
): Record<string, string> | undefined {
  if (!headers) {
    return undefined;
  }

  if (redactHeaderNames.length === 0) {
    return { ...headers };
  }

  const sensitiveNames = new Set(redactHeaderNames.map((name) => name.toLowerCase()));
  const redacted: Record<string, string> = {};

  for (const [name, value] of Object.entries(headers)) {
    redacted[name] = sensitiveNames.has(name.toLowerCase()) ? REDACTED_VALUE : value;
  }

  return redacted;
}

/**
 * Returns a URL with configured query parameter values replaced.
 * Relative URLs and hash fragments are preserved.
 */
export function redactUrl(url: string, redactQueryParams: readonly string[]): string {
  if (redactQueryParams.length === 0) {
    return url;
  }

  const queryStart = url.indexOf('?');
  if (queryStart === -1) {
    return url;
  }

  const hashStart = url.indexOf('#', queryStart);
  const queryEnd = hashStart === -1 ? url.length : hashStart;
  const base = url.slice(0, queryStart);
  const query = url.slice(queryStart + 1, queryEnd);
  const hash = hashStart === -1 ? '' : url.slice(hashStart);

  const sensitiveNames = new Set(redactQueryParams.map((name) => name.toLowerCase()));
  const params = new URLSearchParams(query);
  let redactedAny = false;

  for (const name of [...params.keys()]) {
    if (sensitiveNames.has(name.toLowerCase())) {
      params.set(name, REDACTED_VALUE);
      redactedAny = true;
    }
  }

  return redactedAny ? `${base}?${params.toString()}${hash}` : url;
}
