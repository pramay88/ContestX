import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    testTimeout: 15_000,
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/lib/contact.ts', 'src/lib/firebase/csrf.ts', 'src/lib/firebase/rate-limit.ts', 'src/app/api/**/route.ts'],
      exclude: ['src/app/api/cron/**'],
    },
  },
});
