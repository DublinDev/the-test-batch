import { test as base, expect, type APIResponse } from '@playwright/test';

/**
 * The setup the tests in this folder share: a sandbox on the site, and two ways to prepare it through the API.
 * It is a cut-down copy of tests/fixtures.ts, kept here so the example is complete in one folder.
 */
interface Sandbox {
  /** Turn bug and chaos switches on or off for this test only. */
  setSwitches(patch: Record<string, boolean | number | string>): Promise<void>;
  /** Put bakes in the basket without touching the UI. */
  addToBasket(bakeId: number, quantity?: number): Promise<void>;
}

// The status code goes into the error message. That text is what a retry rule can match.
async function ok(response: APIResponse): Promise<APIResponse> {
  expect(response.ok(), `${response.url()} answered ${response.status()}: ${await response.text()}`).toBeTruthy();
  return response;
}

export const test = base.extend<{ sandbox: Sandbox }>({
  sandbox: [
    async ({ context }, use, testInfo) => {
      // The sandbox is told which attempt this is, so the "api-fails-first-attempts" switch can stop failing on a retry.
      await ok(await context.request.post('/api/sandbox', { data: { attempt: testInfo.retry } }));

      await use({
        async setSwitches(patch) {
          await ok(await context.request.put('/api/sandbox/switches', { data: patch }));
        },
        async addToBasket(bakeId, quantity = 1) {
          await ok(await context.request.post('/api/basket/items', { data: { bakeId, quantity } }));
        },
      });

      await context.request.delete('/api/sandbox');
    },
    { auto: true },
  ],
});

export { expect };
