import { createServer as createApiServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const apiPort = 4175;
const apiServer = createApiServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;

  if (path === '/api/network-error') {
    req.socket.destroy();
    return;
  }
  if (path === '/api/slow') {
    await new Promise((resolve) => setTimeout(resolve, 1600));
  }

  const status = path === '/api/error' ? 500 : 200;
  res.writeHead(status, { 'content-type': 'application/json', 'x-api-radar-demo': 'yes' });
  res.end(JSON.stringify({ status, path }));
});

const vite = await createViteServer({
  configFile: fileURLToPath(new URL('./vite.config.ts', import.meta.url)),
  root,
  server: {
    port: 4174,
    host: '127.0.0.1',
    proxy: {
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
});

apiServer.listen(apiPort, '127.0.0.1', async () => {
  try {
    await vite.listen();
    console.log('Open http://127.0.0.1:4174/dashboard.html');
  } catch (error) {
    apiServer.close();
    console.error(error);
    process.exitCode = 1;
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await vite.close();
    apiServer.close();
  });
}
