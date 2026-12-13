import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Runs the tests against a site that is already running somewhere, such as the hosted one:
 *   BASE_URL=https://example.com npx playwright test --config playwright.live.config.ts
 * It starts no server of its own. Use it sparingly, because the hosted site has daily request limits.
 */
if (!process.env.BASE_URL) throw new Error('Set BASE_URL to the site you want to test.');

export default defineConfig({
  ...base,
  workers: 3,
  webServer: undefined,
  use: { ...base.use, baseURL: process.env.BASE_URL },
});
