import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: false,
  },
  resolve: {
    alias: {
      '@dmsandhika/api-radar': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)),
    },
  },
});
