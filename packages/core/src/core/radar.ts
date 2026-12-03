import { resolveConfig, type RadarConfig, type RadarOptions } from './config';
import { createRequestId } from './id';
import type {
  RadarEventMap,
  RadarEventHandler,
  RadarEventName,
  RadarRequest,
  RadarRequestInput,
  RadarStats,
} from './types';
import { classifyRequest } from '../detectors/classify';
import { isDuplicateRequest } from '../detectors/duplicate';
import { aggregateEndpoints, calculateLatencyStats, type EndpointStats } from '../engine/analytics';
import { isSlowRequest } from '../detectors/slow';
import { RadarLifecycle } from '../engine/lifecycle';
import { installRuntimeAdapters } from '../engine/adapters';
import { RadarEmitter } from '../events/emitter';
import { redactHeaders, redactUrl } from '../privacy/redactor';
import { MemoryStorage } from '../storage/memory';
import type { RadarStorage } from '../storage/types';

export interface Radar {
  readonly config: RadarConfig;
  readonly running: boolean;

  start(): void;
  stop(): void;
  clear(): void;
  destroy(): void;

  /**
   * Low-level adapter hook: normalizes, redacts, stores, and emits a request.
   * Returns null when monitoring is not running.
   */
  record(input: RadarRequestInput): RadarRequest | null;

  getRequests(): RadarRequest[];
  getSlowRequests(): RadarRequest[];
  getErrors(): RadarRequest[];
  getStats(): RadarStats;
  getEndpointStats(): EndpointStats[];

  on<K extends RadarEventName>(event: K, handler: RadarEventHandler<K>): () => void;
  off<K extends RadarEventName>(event: K, handler: RadarEventHandler<K>): void;
}

class RadarImpl implements Radar {
  readonly config: RadarConfig;

  private readonly storage: RadarStorage;
  private readonly emitter = new RadarEmitter<RadarEventMap>();
  private readonly lifecycle = new RadarLifecycle();
  private teardowns: Array<() => void> = [];

  constructor(options: RadarOptions = {}) {
    this.config = resolveConfig(options);
    this.storage = new MemoryStorage(this.config.storage.maxRequests);
  }

  get running(): boolean {
    return this.lifecycle.isRunning;
  }

  start(): void {
    if (!this.config.enabled) {
      return;
    }

    if (!this.lifecycle.start()) return;

    const record = (input: RadarRequestInput) => {
      this.record(input);
    };
    try {
      this.teardowns = installRuntimeAdapters(this.config, record);
    } catch (error) {
      this.lifecycle.stop();
      throw error;
    }
  }

  stop(): void {
    if (!this.lifecycle.stop()) return;
    for (const teardown of this.teardowns.splice(0).reverse()) teardown();
  }

  clear(): void {
    this.storage.clear();
  }

  destroy(): void {
    if (this.lifecycle.stop()) {
      for (const teardown of this.teardowns.splice(0).reverse()) teardown();
    }
    this.lifecycle.destroy();
    this.storage.clear();
    this.emitter.removeAll();
  }

  record(input: RadarRequestInput): RadarRequest | null {
    if (!this.lifecycle.isRunning) {
      return null;
    }

    const request = this.normalize(input);
    request.isDuplicate =
      this.config.detection.duplicateRequests &&
      isDuplicateRequest(request, this.storage.getAll(), this.config.detection.duplicateWindowMs);
    this.storage.add(request);
    this.emit(request);
    return request;
  }

  getRequests(): RadarRequest[] {
    return this.storage.getAll();
  }

  getSlowRequests(): RadarRequest[] {
    return this.storage.getAll().filter((request) => request.isSlow);
  }

  getErrors(): RadarRequest[] {
    return this.storage
      .getAll()
      .filter((request) => request.type === 'http-error' || request.type === 'network-error');
  }

  getStats(): RadarStats {
    const requests = this.storage.getAll();
    let success = 0;
    let httpError = 0;
    let networkError = 0;
    let aborted = 0;
    let slow = 0;
    let duplicates = 0;
    let durationTotal = 0;

    for (const request of requests) {
      durationTotal += request.duration;

      if (request.isSlow) {
        slow += 1;
      }

      if (request.isDuplicate) {
        duplicates += 1;
      }

      switch (request.type) {
        case 'success':
          success += 1;
          break;
        case 'http-error':
          httpError += 1;
          break;
        case 'network-error':
          networkError += 1;
          break;
        case 'aborted':
          aborted += 1;
          break;
      }
    }

    return {
      total: requests.length,
      success,
      httpError,
      networkError,
      aborted,
      slow,
      duplicates,
      averageDuration: requests.length === 0 ? 0 : durationTotal / requests.length,
      ...calculateLatencyStats(requests),
    };
  }

  getEndpointStats(): EndpointStats[] {
    return aggregateEndpoints(this.storage.getAll());
  }

  on<K extends RadarEventName>(event: K, handler: RadarEventHandler<K>): () => void {
    return this.emitter.on(event, handler);
  }

  off<K extends RadarEventName>(event: K, handler: RadarEventHandler<K>): void {
    this.emitter.off(event, handler);
  }

  private normalize(input: RadarRequestInput): RadarRequest {
    const status = input.status ?? null;
    const endedAt = input.endedAt ?? null;
    const computedDuration = endedAt === null ? 0 : endedAt - input.startedAt;
    const duration = Math.max(0, input.duration ?? computedDuration);
    const type = input.type ?? classifyRequest(status, input.aborted === true);
    const requestHeaders = redactHeaders(input.requestHeaders, this.config.privacy.redactHeaders);
    const responseHeaders = redactHeaders(input.responseHeaders, this.config.privacy.redactHeaders);

    return {
      id: input.id ?? createRequestId(),
      method: input.method.trim().toUpperCase(),
      url: redactUrl(input.url, this.config.privacy.redactQueryParams),
      status,
      duration,
      startedAt: input.startedAt,
      endedAt,
      type,
      isSlow: isSlowRequest(duration, this.config.detection.slowRequestThreshold),
      isDuplicate: false,
      ...(input.requestSize === undefined ? {} : { requestSize: input.requestSize }),
      ...(input.responseSize === undefined ? {} : { responseSize: input.responseSize }),
      ...(requestHeaders === undefined ? {} : { requestHeaders }),
      ...(responseHeaders === undefined ? {} : { responseHeaders }),
      ...(this.config.privacy.captureRequestBody && input.requestBody !== undefined
        ? { requestBody: input.requestBody }
        : {}),
      ...(this.config.privacy.captureResponseBody && input.responseBody !== undefined
        ? { responseBody: input.responseBody }
        : {}),
    };
  }

  private emit(request: RadarRequest): void {
    this.emitter.emit('request', request);

    if (request.isSlow) {
      this.emitter.emit('slow-request', request);
    }

    switch (request.type) {
      case 'http-error':
        this.emitter.emit('http-error', request);
        break;
      case 'network-error':
        this.emitter.emit('network-error', request);
        break;
      case 'aborted':
        this.emitter.emit('aborted', request);
        break;
      case 'success':
        break;
    }
  }
}

export function createRadar(options: RadarOptions = {}): Radar {
  return new RadarImpl(options);
}
