import http from 'node:http';
import { createRadar } from '../../packages/core/dist/node.js';

const server = http.createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ message: 'Hello from Node' }));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = server.address();
const url = `http://127.0.0.1:${address.port}/api/hello`;

const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });
radar.on('request', ({ method, url: recordedUrl, status, type }) => {
  console.log('Observed:', method, recordedUrl, status, type);
});
radar.start();

try {
  const response = await fetch(`${url}?token=secret`);
  console.log('Fetch:', await response.json());

  await new Promise((resolve, reject) => {
    http
      .get(url, (incoming) => {
        incoming.resume();
        incoming.on('end', resolve);
        incoming.on('error', reject);
      })
      .on('error', reject);
  });

  // Observers are scheduled after the application promise resolves.
  await new Promise((resolve) => setImmediate(resolve));
  console.log('Stats:', radar.getStats());
} finally {
  radar.destroy();
  await new Promise((resolve) => server.close(resolve));
}
