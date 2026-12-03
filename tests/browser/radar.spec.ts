import { expect, test, type Page } from '@playwright/test';

type RecordType = 'success' | 'http-error' | 'network-error' | 'aborted';
type RequestRecord = { method: string; url: string; status: number | null; type: RecordType };
type RadarWindow = Window & {
  radar: {
    running: boolean;
    start(): void;
    stop(): void;
    getRequests(): RequestRecord[];
    getStats(): { total: number };
  };
  nativeFetch: typeof fetch;
  nativeOpen: XMLHttpRequest['open'];
  nativeSend: XMLHttpRequest['send'];
};

async function waitForRecord(page: Page, path: string, type: RecordType) {
  await expect
    .poll(() =>
      page.evaluate(
        ({ path, type }) =>
          (window as unknown as RadarWindow).radar
            .getRequests()
            .find(
              (record) =>
                new URL(record.url, location.href).pathname === path && record.type === type,
            ),
        { path, type },
      ),
    )
    .toBeTruthy();
  return page.evaluate(
    ({ path, type }) =>
      (window as unknown as RadarWindow).radar
        .getRequests()
        .find(
          (record) => new URL(record.url, location.href).pathname === path && record.type === type,
        )!,
    { path, type },
  );
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const browser = window as unknown as RadarWindow;
    browser.nativeFetch = window.fetch;
    browser.nativeOpen = XMLHttpRequest.prototype.open;
    browser.nativeSend = XMLHttpRequest.prototype.send;
  });
  await page.goto('/dashboard.html');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as RadarWindow).radar?.running))
    .toBe(true);
});

for (const transport of ['fetch', 'xhr'] as const) {
  test(`${transport}: captures success, HTTP error, network failure and abort`, async ({
    page,
  }) => {
    // A failed browser request is deterministic without relying on a proxy's socket teardown.
    await page.route(`**/api/${transport}-offline`, (route) => route.abort('failed'));

    for (const [path, type, status] of [
      [`/api/${transport}-ok?token=secret`, 'success', 200],
      ['/api/error', 'http-error', 500],
      [`/api/${transport}-offline`, 'network-error', null],
    ] as const) {
      const result = await page.evaluate(
        async ({ transport, path }) => {
          if (transport === 'fetch') {
            try {
              const response = await fetch(path);
              return response.status;
            } catch {
              return null;
            }
          }
          return new Promise<number | null>((resolve) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', path);
            xhr.addEventListener('loadend', () => resolve(xhr.status || null));
            xhr.send();
          });
        },
        { transport, path },
      );
      expect(result).toBe(status);
      const record = await waitForRecord(page, new URL(path, 'http://localhost').pathname, type);
      expect(record.status).toBe(status);
      expect(record.method).toBe('GET');
      if (path.includes('token=')) {
        expect(record.url).not.toContain('secret');
        expect(new URL(record.url, 'http://localhost').searchParams.get('token')).toBe(
          '[REDACTED]',
        );
      }
    }

    const abortResult = await page.evaluate(async (transport) => {
      if (transport === 'fetch') {
        const controller = new AbortController();
        const promise = fetch('/api/slow', { signal: controller.signal });
        controller.abort();
        try {
          await promise;
          return 'unexpected success';
        } catch (error) {
          return (error as Error).name;
        }
      }
      return new Promise<string>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/slow');
        xhr.addEventListener('loadend', () =>
          resolve(xhr.status === 0 ? 'aborted' : 'unexpected success'),
        );
        xhr.send();
        xhr.abort();
      });
    }, transport);
    expect(abortResult).toBe(transport === 'fetch' ? 'AbortError' : 'aborted');
    expect((await waitForRecord(page, '/api/slow', 'aborted')).status).toBeNull();
    expect(
      await page.evaluate(() => (window as unknown as RadarWindow).radar.getStats().total),
    ).toBe(4);
  });
}

test('stop restores native Fetch and XHR, suppresses recording, and restart patches again', async ({
  page,
}) => {
  const identity = () =>
    page.evaluate(() => {
      const browser = window as unknown as RadarWindow;
      return {
        running: browser.radar.running,
        fetchPatched: fetch !== browser.nativeFetch,
        openPatched: XMLHttpRequest.prototype.open !== browser.nativeOpen,
        sendPatched: XMLHttpRequest.prototype.send !== browser.nativeSend,
        count: browser.radar.getRequests().length,
      };
    });

  expect(await identity()).toMatchObject({
    running: true,
    fetchPatched: true,
    openPatched: true,
    sendPatched: true,
  });
  await page.evaluate(() => (window as unknown as RadarWindow).radar.stop());
  expect(await identity()).toMatchObject({
    running: false,
    fetchPatched: false,
    openPatched: false,
    sendPatched: false,
    count: 0,
  });
  await page.evaluate(async () => {
    await fetch('/api/unobserved');
    await new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', '/api/unobserved');
      xhr.addEventListener('loadend', () => resolve());
      xhr.send();
    });
  });
  expect((await identity()).count).toBe(0);

  await page.evaluate(() => (window as unknown as RadarWindow).radar.start());
  expect(await identity()).toMatchObject({
    running: true,
    fetchPatched: true,
    openPatched: true,
    sendPatched: true,
  });
  await page.evaluate(() => fetch('/api/again'));
  await waitForRecord(page, '/api/again', 'success');
  expect((await identity()).count).toBe(1);
});

test('dashboard renders live request data and basic controls', async ({ page }) => {
  const dashboard = page.locator('radar-dashboard');
  await expect(dashboard.locator('h1')).toHaveText('API Radar');
  await expect(dashboard.locator('.state')).toContainText('Capturing');
  await expect(dashboard.locator('.readout-value')).toHaveText('0');
  await page.locator('#ok').click();
  await waitForRecord(page, '/api/ok', 'success');
  await expect(dashboard.locator('.readout-value')).toHaveText('1');
  await expect(dashboard.locator('.request-row')).toHaveCount(1);
  await expect(dashboard.locator('.detail-panel')).toContainText('/api/ok');
  await dashboard.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(dashboard).toHaveAttribute('data-theme', 'dark');
  await dashboard.getByRole('button', { name: 'Clear history' }).click();
  await expect(dashboard.locator('.readout-value')).toHaveText('0');
});
