import { defineConfig } from '@playwright/test';

const port = Number(process.env.RADAR_BROWSER_PORT ?? 4274);

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: 'chromium',
    headless: true,
  },
  webServer: {
    command: 'node tests/browser/server.mjs',
    url: `http://127.0.0.1:${port}/dashboard.html`,
    env: { RADAR_BROWSER_PORT: String(port) },
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
