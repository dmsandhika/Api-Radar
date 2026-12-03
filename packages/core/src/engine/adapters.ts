import type { RadarConfig } from '../core/config';
import type { RadarRequestInput } from '../core/types';
import { installBrowserFetch } from '../interceptors/fetch/browser';
import { installNodeFetch } from '../interceptors/fetch/node';
import { installBrowserXhr } from '../interceptors/xhr/browser';

export function installRuntimeAdapters(
  config: RadarConfig,
  record: (input: RadarRequestInput) => void,
): Array<() => void> {
  const browser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const runtime = config.adapter === 'auto' ? (browser ? 'browser' : 'node') : config.adapter;
  const teardowns: Array<() => void> = [];
  try {
    if (runtime === 'browser') {
      if (config.monitor.fetch) teardowns.push(installBrowserFetch(record));
      if (config.monitor.xhr) teardowns.push(installBrowserXhr(record));
    } else if (typeof process !== 'undefined' && process.versions?.node) {
      if (config.monitor.fetch) teardowns.push(installNodeFetch(record));
      // The dedicated Node entrypoint registers the synchronous installer.
      // The default/browser bundle never imports node:http or node:https.
      if (config.monitor.nodeHttp) teardowns.push(...installNodeAdapters(record));
    }
    return teardowns;
  } catch (error) {
    for (const teardown of teardowns.reverse()) teardown();
    throw error;
  }
}

let nodeInstaller: ((record: (input: RadarRequestInput) => void) => () => void) | undefined;
export function setNodeHttpInstaller(installer: typeof nodeInstaller): void {
  nodeInstaller = installer;
}
function installNodeAdapters(record: (input: RadarRequestInput) => void): Array<() => void> {
  return nodeInstaller ? [nodeInstaller(record)] : [];
}
