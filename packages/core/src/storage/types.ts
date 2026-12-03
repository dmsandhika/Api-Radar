import type { RadarRequest } from '../core/types';

/**
 * Replaceable storage contract consumed by the Core engine.
 * Implementations must keep request history bounded.
 */
export interface RadarStorage {
  readonly size: number;
  readonly capacity: number;
  add(request: RadarRequest): void;
  getAll(): RadarRequest[];
  clear(): void;
}
