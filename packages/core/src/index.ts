/**
 * API Radar public entry point.
 */

export const API_RADAR_VERSION = '0.1.0';

export { createRadar } from './core/radar';
export type { Radar } from './core/radar';

export {
  DEFAULT_DUPLICATE_WINDOW_MS,
  DEFAULT_MAX_REQUESTS,
  DEFAULT_REDACT_HEADERS,
  DEFAULT_SLOW_REQUEST_THRESHOLD,
} from './core/config';
export type { RadarAdapter, RadarConfig, RadarOptions } from './core/config';

export type {
  RadarEventHandler,
  RadarEventMap,
  RadarEventName,
  RadarRequest,
  RadarRequestInput,
  RadarRequestType,
  RadarStats,
} from './core/types';

export type { RadarStorage } from './storage/types';
export type { EndpointStats } from './engine/analytics';
