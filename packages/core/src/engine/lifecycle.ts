export type RadarLifecycleState = 'idle' | 'running' | 'stopped' | 'destroyed';

/**
 * Tracks the Radar instance lifecycle.
 * Repeated start/stop/destroy calls are safe and idempotent.
 */
export class RadarLifecycle {
  private state: RadarLifecycleState = 'idle';

  get current(): RadarLifecycleState {
    return this.state;
  }

  get isRunning(): boolean {
    return this.state === 'running';
  }

  get isDestroyed(): boolean {
    return this.state === 'destroyed';
  }

  start(): boolean {
    if (this.state === 'destroyed') {
      throw new Error('Cannot start a destroyed Radar instance.');
    }

    if (this.state === 'running') {
      return false;
    }

    this.state = 'running';
    return true;
  }

  stop(): boolean {
    if (this.state !== 'running') {
      return false;
    }

    this.state = 'stopped';
    return true;
  }

  destroy(): boolean {
    if (this.state === 'destroyed') {
      return false;
    }

    this.state = 'destroyed';
    return true;
  }
}
