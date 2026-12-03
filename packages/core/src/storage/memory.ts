import type { RadarRequest } from '../core/types';
import type { RadarStorage } from './types';

/**
 * Bounded in-memory request history.
 * When full, the oldest request is evicted first.
 */
export class MemoryStorage implements RadarStorage {
  private readonly requests: RadarRequest[] = [];

  constructor(readonly capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('MemoryStorage capacity must be a positive integer.');
    }
  }

  get size(): number {
    return this.requests.length;
  }

  add(request: RadarRequest): void {
    this.requests.push(request);
    while (this.requests.length > this.capacity) {
      this.requests.shift();
    }
  }

  getAll(): RadarRequest[] {
    return this.requests.slice();
  }

  clear(): void {
    this.requests.length = 0;
  }
}
