import { performance } from 'node:perf_hooks';
import { createServer } from 'node:http';
import { createRadar } from '../packages/core/dist/node.js';

const iterations = Number(process.env.BENCH_ITERATIONS ?? 300);
const records = Number(process.env.BENCH_RECORDS ?? 20000);
if (!Number.isInteger(iterations) || iterations < 1 || !Number.isInteger(records) || records < 1) {
  throw new RangeError('Benchmark counts must be positive integers');
}

const server = createServer((_req, res) => res.writeHead(204).end());
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = server.address();
if (!address || typeof address === 'string') throw new Error('Cannot determine server address');
const url = `http://127.0.0.1:${address.port}/ping`;

const sample = async (count) => {
  const started = performance.now();
  for (let index = 0; index < count; index++) {
    const response = await fetch(url);
    if (response.status !== 204) throw new Error(`Unexpected status ${response.status}`);
  }
  return performance.now() - started;
};

try {
  // Warm up the connection/JIT before the timed runs.
  await sample(20);
  const baseline = await sample(iterations);
  const radar = createRadar({ monitor: { nodeHttp: false } });
  let monitored;
  try {
    radar.start();
    monitored = await sample(iterations);
    if (radar.getRequests().length !== Math.min(iterations, radar.config.storage.maxRequests)) {
      throw new Error('Observed request count differs from expected bounded history');
    }
  } finally {
    radar.destroy();
  }

  const recordRadar = createRadar({ monitor: { fetch: false, nodeHttp: false } });
  recordRadar.start();
  let recordMs;
  try {
    const started = performance.now();
    for (let index = 0; index < records; index++) {
      recordRadar.record({
        method: 'GET',
        url: `/api/items?cursor=${index}`,
        status: 200,
        startedAt: index,
        endedAt: index + 3,
      });
    }
    recordMs = performance.now() - started;
  } finally {
    recordRadar.destroy();
  }

  console.log(
    JSON.stringify(
      {
        fetch: {
          iterations,
          baselineMs: Number(baseline.toFixed(2)),
          monitoredMs: Number(monitored.toFixed(2)),
          baselineMsPerRequest: Number((baseline / iterations).toFixed(3)),
          monitoredMsPerRequest: Number((monitored / iterations).toFixed(3)),
          estimatedDifferenceMsPerRequest: Number(((monitored - baseline) / iterations).toFixed(3)),
        },
        record: {
          iterations: records,
          totalMs: Number(recordMs.toFixed(2)),
          msPerRecord: Number((recordMs / records).toFixed(4)),
        },
      },
      null,
      2,
    ),
  );
  console.log(
    'End-to-end localhost fetch timing is sensitive to network/OS/JIT noise; the record() run excludes adapters. Neither is a production SLA.',
  );
} finally {
  await new Promise((resolve) => server.close(resolve));
}
