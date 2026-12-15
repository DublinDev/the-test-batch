import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const examplesDir = fileURLToPath(new URL('./examples', import.meta.url));

// An example folder with its own playwright.config.ts runs on its own, usually because it fails on purpose.
const examplesWithOwnConfig = readdirSync(examplesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`${examplesDir}/${entry.name}/playwright.config.ts`))
  .map((entry) => `**/examples/${entry.name}/**`);

// The examples import nothing but Playwright, so the cookie banner is dismissed here instead of in a fixture.
const cookieChoiceMade = {
  cookies: [],
  origins: [
    {
      origin: new URL(process.env.BASE_URL ?? 'http://localhost:4173').origin,
      localStorage: [{ name: 'tb_cookie_choice', value: 'essential' }],
    },
  ],
};

/**
 * The tests start the site themselves, so `npx playwright test` is all you need.
 * Nothing here depends on the public site or on the internet.
 */
export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    // The reference suite in tests/.
    { name: 'chromium', testDir: './tests', use: { ...devices['Desktop Chrome'] } },
    // One Playwright feature per folder in examples/. See examples/README.md.
    {
      name: 'examples',
      testDir: './examples',
      testIgnore: examplesWithOwnConfig,
      use: { ...devices['Desktop Chrome'], storageState: cookieChoiceMade },
    },
  ],
  webServer: {
    command: 'npm run build && npm start',
    url: 'http://localhost:4173/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
