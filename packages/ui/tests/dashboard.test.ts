import { afterEach, describe, expect, it } from 'vitest';
import { createRadar, type Radar, type RadarOptions } from '@dmsandhika/api-radar';
import { ApiRadarDashboard, defineRadarDashboard } from '../src/index';

defineRadarDashboard('radar-dashboard-test');

const radars: Radar[] = [];
let clock = 1000;

afterEach(() => {
  for (const radar of radars.splice(0)) radar.destroy();
  document.body.innerHTML = '';
});

function mount(options: RadarOptions = {}): { radar: Radar; element: ApiRadarDashboard } {
  const radar = createRadar({
    adapter: 'browser',
    monitor: { fetch: false, xhr: false },
    ...options,
  });
  radars.push(radar);
  radar.start();

  const element = document.createElement('radar-dashboard-test') as ApiRadarDashboard;
  element.radar = radar;
  document.body.append(element);
  return { radar, element };
}

function record(radar: Radar, overrides: Record<string, unknown> = {}): void {
  clock += 10;
  radar.record({
    method: 'GET',
    url: '/api/items',
    status: 200,
    startedAt: clock,
    endedAt: clock + 20,
    ...overrides,
  } as Parameters<Radar['record']>[0]);
}

function text(element: ApiRadarDashboard): string {
  return element.shadowRoot?.textContent ?? '';
}

describe('ApiRadarDashboard', () => {
  it('renders overview, live requests, latency, endpoints, and the inspector', async () => {
    const { radar, element } = mount({ detection: { slowRequestThreshold: 10 } });
    await element.updateComplete;

    record(radar, { id: 'a', url: '/api/items?page=1', duration: 5 });
    record(radar, {
      id: 'b',
      method: 'POST',
      url: '/api/items',
      status: 500,
      type: 'http-error',
      duration: 50,
      requestHeaders: { Authorization: 'Bearer secret' },
      requestBody: '{"secret":true}',
    });
    await element.updateComplete;
    (element.shadowRoot?.querySelector('tr[data-id="b"]') as HTMLElement)?.click();
    await element.updateComplete;

    const content = text(element);
    expect(content).toContain('API Radar');
    expect(content).toContain('Capturing');
    expect(content).toContain('2 of 2 shown');
    expect(content).toContain('/api/items');
    expect(content).toContain('HTTP error');
    expect(content).toContain('50 ms');
    expect(content).toContain('P95');
    expect(content).toContain('Endpoint ledger');
    expect(content).toContain('[REDACTED]');
    expect(content).toContain('Not captured. Bodies are opt-in and off by default.');
    expect(content).not.toContain('{"secret":true}');
    expect(element.shadowRoot?.querySelectorAll('tbody tr').length).toBeGreaterThanOrEqual(2);
  });

  it('filters the request table and resets filters', async () => {
    const { radar, element } = mount();
    record(radar, { id: 'a', url: '/api/items' });
    record(radar, { id: 'b', url: '/api/login', status: 401, type: 'http-error' });
    await element.updateComplete;

    const search = element.shadowRoot?.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'login';
    search.dispatchEvent(new Event('input'));
    await element.updateComplete;
    expect(text(element)).toContain('1 of 2 shown');

    const reset = [...(element.shadowRoot?.querySelectorAll('button') ?? [])].find((button) =>
      button.textContent?.includes('Reset filters'),
    );
    reset?.click();
    await element.updateComplete;
    expect(text(element)).toContain('2 of 2 shown');
  });

  it('toggles the theme and clears history', async () => {
    const { radar, element } = mount();
    record(radar, { id: 'a' });
    await element.updateComplete;

    const buttons = [...(element.shadowRoot?.querySelectorAll('button') ?? [])];
    const initialTheme = element.getAttribute('data-theme');
    buttons
      .find(
        (button) => button.textContent?.includes('Use') && button.textContent?.includes('theme'),
      )
      ?.click();
    await element.updateComplete;
    expect(element.getAttribute('data-theme')).not.toBe(initialTheme);

    [...(element.shadowRoot?.querySelectorAll('button') ?? [])]
      .find((button) => button.textContent?.includes('Clear history'))
      ?.click();
    await element.updateComplete;
    expect(radar.getRequests()).toHaveLength(0);
    expect(text(element)).toContain('0 of 0 shown');
  });

  it('shows captured bodies when privacy allows them', async () => {
    const { radar, element } = mount({
      privacy: { captureRequestBody: true, captureResponseBody: true },
    });
    record(radar, { id: 'a', requestBody: '{"request":1}', responseBody: '{"response":2}' });
    await element.updateComplete;

    expect(text(element)).toContain('{"request":1}');
    expect(text(element)).toContain('{"response":2}');
  });

  it('updates when a new request event is emitted', async () => {
    const { radar, element } = mount();
    await element.updateComplete;
    expect(text(element)).toContain('0 of 0 shown');

    record(radar, { id: 'a' });
    await element.updateComplete;
    expect(text(element)).toContain('1 of 1 shown');
  });
});
