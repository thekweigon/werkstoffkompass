import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    testTimeout: 10000,
    maxWorkers: '50%',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // src/sw/sw.ts is pure event wiring around tested functions; verified by E2E with a real service worker.
      exclude: ['src/main.tsx', 'src/sw/sw.ts', 'src/test/**', 'src/**/*.d.ts'],
    },
  },
});
