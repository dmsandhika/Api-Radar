import { describe, expect, it } from 'vitest';
import { REDACTED_VALUE, redactHeaders, redactUrl } from '../src/privacy/redactor';

describe('redactHeaders', () => {
  it('returns undefined when headers are absent', () => {
    expect(redactHeaders(undefined, ['authorization'])).toBeUndefined();
  });

  it('matches header names case-insensitively without mutating input', () => {
    const headers = { Authorization: 'Bearer secret', 'X-Trace': 'trace-1' };
    const redacted = redactHeaders(headers, ['AUTHORIZATION']);
    expect(redacted).toEqual({ Authorization: REDACTED_VALUE, 'X-Trace': 'trace-1' });
    expect(headers.Authorization).toBe('Bearer secret');
  });

  it('copies headers when no redaction rules are configured', () => {
    const headers = { Authorization: 'Bearer secret' };
    const redacted = redactHeaders(headers, []);
    expect(redacted).toEqual(headers);
    expect(redacted).not.toBe(headers);
  });
});

describe('redactUrl', () => {
  it('leaves URLs untouched without rules or query strings', () => {
    expect(redactUrl('/api?token=secret', [])).toBe('/api?token=secret');
    expect(redactUrl('/api/items', ['token'])).toBe('/api/items');
  });

  it('redacts matching query parameters and preserves hash fragments', () => {
    const url = redactUrl('https://api.test/items?token=secret&page=2#list', ['token']);
    expect(url).toContain(`token=${encodeURIComponent(REDACTED_VALUE)}`);
    expect(url).toContain('page=2');
    expect(url).toContain('#list');
    expect(url).not.toContain('secret');
  });

  it('supports relative URLs and case-insensitive parameter names', () => {
    expect(redactUrl('/api?API_KEY=secret', ['api_key'])).toBe(
      `/api?API_KEY=${encodeURIComponent(REDACTED_VALUE)}`,
    );
  });
});
