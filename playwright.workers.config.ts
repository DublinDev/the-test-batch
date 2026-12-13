import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Runs the same tests against the Cloudflare Workers runtime (workerd with a local D1 database)
 * instead of Node. This is how we check that the hosted site behaves like the local one.
 */
export default defineConfig({
  ...base,
  webServer: {
    command: 'npm run build && npm run start:workers',
    url: 'http://localhost:4173/api/health',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
