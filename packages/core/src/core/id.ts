let fallbackCounter = 0;

export function createRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  fallbackCounter += 1;
  return `req_${Date.now().toString(36)}_${fallbackCounter.toString(36)}`;
}
