import { createServer as createApiServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const host = '127.0.0.1';
const port = Number(process.env.RADAR_BROWSER_PORT);
const api = createApiServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path === '/api/slow') await new Promise((resolve) => setTimeout(resolve, 1600));
  const status = path === '/api/error' ? 500 : 200;
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ status, path }));
});
await new Promise((resolve) => api.listen(0, host, resolve));
const apiPort = api.address().port;

const vite = await createViteServer({
  configFile: fileURLToPath(new URL('../../examples/vanilla/vite.config.ts', import.meta.url)),
  root: fileURLToPath(new URL('../../examples/vanilla/', import.meta.url)),
  server: {
    host,
    port,
    strictPort: true,
    proxy: { '/api': `http://${host}:${apiPort}` },
  },
});
try {
  await vite.listen();
} catch (error) {
  api.close();
  throw error;
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await vite.close();
    api.close();
  });
}
