import { describe, expect, it } from 'vitest';
import { API_RADAR_VERSION } from '../src/index';

describe('API Radar package scaffold', () => {
  it('exposes its version', () => {
    expect(API_RADAR_VERSION).toBe('0.1.0');
  });
});
