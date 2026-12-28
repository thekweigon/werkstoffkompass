import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: '50%',
  timeout: 30000,
  expect: { timeout: 5000 },
  // Release-1 specs run without a service worker; offline specs opt in with test.use({ serviceWorkers: 'allow' }) (ADR-0006).
  // German device by default (source language); specs for other languages set their own locale (US-022).
  use: { baseURL: `http://localhost:${port}`, serviceWorkers: 'block', locale: 'de-DE' },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'webkit-iphone', use: { ...devices['iPhone 13'] } },
    {
      // Local fallback when WebKit is not installed (ADR-0006).
      name: 'chromium-iphone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
    },
  ],
});
