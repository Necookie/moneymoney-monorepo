import { defineConfig, devices } from '@playwright/test';
import { FAKE_PUBLISHABLE_KEY } from './e2e/clerk';

/**
 * E2E tests run against the production build on the local Workers runtime, so the redirects,
 * headers and Worker routes are the ones that get deployed. Clerk's servers are faked
 * (`e2e/clerk.ts`); no keys are needed.
 *
 * Set E2E_BASE_URL to test an already-running copy built with the same fake key.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const externalBaseUrl = process.env.E2E_BASE_URL;
const baseURL = externalBaseUrl ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npx vite build && npx wrangler dev --port ${PORT}`,
        url: `${baseURL}/sign-in`,
        timeout: 120_000,
        reuseExistingServer: !process.env.CI,
        stdout: 'ignore',
        stderr: 'pipe',
        env: { VITE_CLERK_PUBLISHABLE_KEY: FAKE_PUBLISHABLE_KEY },
      },
});
