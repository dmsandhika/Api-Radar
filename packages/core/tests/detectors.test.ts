import { describe, expect, it } from 'vitest';
import { classifyRequest } from '../src/detectors/classify';
import { isSlowRequest } from '../src/detectors/slow';

describe('classifyRequest', () => {
  it('treats 2xx and 3xx as success', () => {
    expect(classifyRequest(200)).toBe('success');
    expect(classifyRequest(204)).toBe('success');
    expect(classifyRequest(304)).toBe('success');
  });

  it('treats 4xx and 5xx as HTTP errors', () => {
    expect(classifyRequest(400)).toBe('http-error');
    expect(classifyRequest(500)).toBe('http-error');
  });

  it('treats missing or zero status as network errors', () => {
    expect(classifyRequest(null)).toBe('network-error');
    expect(classifyRequest(0)).toBe('network-error');
  });

  it('lets aborts win over inferred classification', () => {
    expect(classifyRequest(200, true)).toBe('aborted');
    expect(classifyRequest(500, true)).toBe('aborted');
  });
});

describe('isSlowRequest', () => {
  it('only flags durations strictly above the threshold', () => {
    expect(isSlowRequest(99, 100)).toBe(false);
    expect(isSlowRequest(100, 100)).toBe(false);
    expect(isSlowRequest(101, 100)).toBe(true);
  });
});
