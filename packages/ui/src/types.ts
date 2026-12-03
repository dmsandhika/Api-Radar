import type { Radar } from '@dmsandhika/api-radar';

/** Public Core contract only; UI does not import Core internals. */
export type RadarDashboardSource = Pick<
  Radar,
  'getRequests' | 'getStats' | 'getEndpointStats' | 'on' | 'off' | 'clear' | 'running' | 'config'
>;
