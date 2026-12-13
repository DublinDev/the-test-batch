import { defineConfig } from '@playwright/test';
import oneRule from './playwright.config';

/**
 * Two retry rules at once.
 *
 *   npx playwright test --config examples/conditional-retries/more-rules.config.ts
 *
 * This run ends with "1 failed, 1 flaky" on purpose. See the README next to this file.
 */
export default defineConfig({
  ...oneRule,
  testMatch: 'more-rules.spec.ts',

  // After each failed attempt, every rule that matches is considered and the largest count applies.
  // The order of the rules makes no difference.
  retries: [
    { count: 1 }, // any failure
    { count: 3, condition: /answered 5\d\d/ }, // a 5xx from the API
  ],
});
