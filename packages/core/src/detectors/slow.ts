/**
 * A request is slow only when it strictly exceeds the configured threshold.
 */
export function isSlowRequest(duration: number, slowRequestThreshold: number): boolean {
  return duration > slowRequestThreshold;
}
