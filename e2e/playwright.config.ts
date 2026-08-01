import path from 'path';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  globalSetup: require.resolve('./global-setup'),
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    storageState: path.join(__dirname, '.auth', 'admin.json'),
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
    {
      // Regression guard for the Secure-cookie-over-HTTP bug: WebKit drops
      // Secure cookies on http:// origins while Chromium accepts them, so
      // this project re-runs the sign-in redirect spec under webkit to
      // catch a dropped gc_session session cookie that chromium would miss.
      name: 'webkit-secure-cookie-regression',
      use: { browserName: 'webkit' },
      testMatch: /sign-in-redirect\.spec\.ts/,
    },
  ],
});
