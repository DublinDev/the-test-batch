import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import base from '../../playwright.config';

/**
 * Conditional retries, new in Playwright 1.66: `retries` can be a list of rules instead of a number.
 *
 *   npx playwright test --config examples/conditional-retries/playwright.config.ts
 *
 * This run ends with "1 failed, 1 flaky" on purpose. See the README next to this file.
 */
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: 'basket.spec.ts',
  // The root config has one project per folder. This example is its own folder, so it needs only a browser.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  workers: 1,
  reporter: [['list']],

  // Each rule's condition is matched against the error message of the attempt that just failed.
  // A failure that matches no rule is not retried at all.
  retries: [{ count: 2, condition: /answered 5\d\d/ }],

  // Things to try, one at a time:
  //
  // retries: 2,
  //   The old way. The real bug in basket.spec.ts now fails three times instead of once.
  //
  // retries: [{ count: 2, condition: /Timeout/ }],
  //   Too broad. Every failed locator assertion prints a "Timeout:" line, so the real bug is retried again.
  //
  // For two rules at once, see more-rules.config.ts.

  // The site lives two folders up, so the server is started from there.
  webServer: { ...base.webServer!, cwd: fileURLToPath(new URL('../..', import.meta.url)) },
});
