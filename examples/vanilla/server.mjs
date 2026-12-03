import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const html = fileURLToPath(new URL('./index.html', import.meta.url));
const sdk = fileURLToPath(new URL('../../packages/core/dist/index.js', import.meta.url));

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;

  if (path === '/api/network-error') {
    req.socket.destroy();
    return;
  }
  if (path === '/api/slow') {
    await new Promise((resolve) => setTimeout(resolve, 1600));
  }
  if (path.startsWith('/api/')) {
    const status = path === '/api/error' ? 500 : 200;
    res.writeHead(status, { 'content-type': 'application/json', 'x-api-radar-demo': 'yes' });
    res.end(JSON.stringify({ status, path }));
    return;
  }

  if (path !== '/' && path !== '/sdk.js') {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : 'text/javascript' });
    res.end(await readFile(path === '/' ? html : sdk));
  } catch (error) {
    res.writeHead(500).end('Run `pnpm build` first.');
    console.error(error);
  }
});

const port = Number(process.env.PORT ?? 4173);
server.listen(port, '127.0.0.1', () => {
  console.log(`Open http://127.0.0.1:${port}`);
});
