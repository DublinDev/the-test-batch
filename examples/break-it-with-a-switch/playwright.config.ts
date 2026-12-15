import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import base from '../../playwright.config';

/**
 * Turning on a bug switch from a test, so the test fails on purpose.
 *
 *   npx playwright test --config examples/break-it-with-a-switch/playwright.config.ts
 *
 * This run ends with "1 failed, 1 passed". See the README next to this file.
 */
export default defineConfig({
  ...base,
  testDir: '.',
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Dismisses the cookie banner, the same way the examples project in the root config does.
        storageState: {
          cookies: [],
          origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'tb_cookie_choice', value: 'essential' }] }],
        },
      },
    },
  ],
  workers: 1,
  retries: 0,
  reporter: [['list']],

  // The site lives two folders up, so the server is started from there.
  webServer: { ...base.webServer!, cwd: fileURLToPath(new URL('../..', import.meta.url)) },
});
