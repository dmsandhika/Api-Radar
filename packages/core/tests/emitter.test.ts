import { describe, expect, it, vi } from 'vitest';
import { RadarEmitter } from '../src/events/emitter';

type Events = {
  ping: { value: number };
  pong: { value: number };
};

describe('RadarEmitter', () => {
  it('subscribes, emits, unsubscribes, and reports listener counts', () => {
    const emitter = new RadarEmitter<Events>();
    const handler = vi.fn();
    const unsubscribe = emitter.on('ping', handler);
    expect(emitter.listenerCount('ping')).toBe(1);
    expect(emitter.listenerCount()).toBe(1);

    emitter.emit('ping', { value: 1 });
    expect(handler).toHaveBeenCalledWith({ value: 1 });

    unsubscribe();
    expect(emitter.listenerCount('ping')).toBe(0);
    emitter.emit('ping', { value: 2 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('removes only the requested handler and clears everything', () => {
    const emitter = new RadarEmitter<Events>();
    const first = vi.fn();
    const second = vi.fn();
    emitter.on('pong', first);
    emitter.on('pong', second);
    emitter.off('pong', first);
    emitter.emit('pong', { value: 1 });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    emitter.removeAll();
    expect(emitter.listenerCount()).toBe(0);
  });

  it('keeps notifying listeners when one of them throws', () => {
    const emitter = new RadarEmitter<Events>();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const healthy = vi.fn();
    emitter.on('ping', () => {
      throw new Error('failure');
    });
    emitter.on('ping', healthy);
    expect(() => emitter.emit('ping', { value: 1 })).not.toThrow();
    expect(healthy).toHaveBeenCalledTimes(1);
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });
});
