import { describe, expect, it } from 'vitest';
import type { RadarRequest } from '../src/core/types';
import { MemoryStorage } from '../src/storage/memory';

const request = (id: string): RadarRequest => ({
  id,
  method: 'GET',
  url: '/',
  status: 200,
  duration: 1,
  startedAt: 0,
  endedAt: 1,
  type: 'success',
  isSlow: false,
  isDuplicate: false,
});

describe('MemoryStorage', () => {
  it('rejects invalid capacity', () => {
    expect(() => new MemoryStorage(0)).toThrow(RangeError);
    expect(() => new MemoryStorage(-1)).toThrow(RangeError);
    expect(() => new MemoryStorage(1.5)).toThrow(RangeError);
  });

  it('evicts oldest requests when capacity is exceeded', () => {
    const storage = new MemoryStorage(2);
    storage.add(request('1'));
    storage.add(request('2'));
    storage.add(request('3'));
    expect(storage.size).toBe(2);
    expect(storage.capacity).toBe(2);
    expect(storage.getAll().map((item) => item.id)).toEqual(['2', '3']);
  });

  it('returns copies and clears safely', () => {
    const storage = new MemoryStorage(5);
    storage.add(request('1'));
    const snapshot = storage.getAll();
    snapshot.length = 0;
    expect(storage.size).toBe(1);
    storage.clear();
    expect(storage.size).toBe(0);
    expect(storage.getAll()).toEqual([]);
  });
});
