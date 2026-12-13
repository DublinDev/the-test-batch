import { test as base, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { SEEDED_ACCOUNTS } from '../server/accounts';
import type { Switches } from '../shared/switches';
import type { Basket, User } from '../shared/types';

export const accounts = {
  customer: SEEDED_ACCOUNTS.find((a) => a.id === 'user-customer')!,
  admin: SEEDED_ACCOUNTS.find((a) => a.id === 'user-admin')!,
  locked: SEEDED_ACCOUNTS.find((a) => a.id === 'user-locked')!,
};

export interface Sandbox {
  id: string;
  /** Turn bug and chaos switches on or off for this test only. */
  setSwitches(patch: Partial<Switches>): Promise<void>;
  /** Put bakes in the basket without touching the UI. */
  addToBasket(bakeId: number, quantity?: number, optionId?: string): Promise<Basket>;
  /** Sign in through the API. The page is signed in the next time it loads. */
  loginAs(role: 'customer' | 'admin'): Promise<User>;
}

interface Fixtures {
  /** The cookie banner is dismissed before each test unless a test opts out with test.use({ acceptCookies: false }). */
  acceptCookies: boolean;
  sandbox: Sandbox;
  /** API client that shares cookies, and therefore the sandbox and the session, with the page. */
  api: APIRequestContext;
}

async function ok(response: APIResponse): Promise<APIResponse> {
  expect(response.ok(), `${response.url()} answered ${response.status()}: ${await response.text()}`).toBeTruthy();
  return response;
}

export const test = base.extend<Fixtures>({
  acceptCookies: [true, { option: true }],

  api: async ({ context }, use) => {
    await use(context.request);
  },

  /**
   * Every test gets its own sandbox: its own basket, sessions and switches.
   * Tests can run in parallel, in any order, and never see each other's data.
   */
  sandbox: [
    async ({ context, acceptCookies }, use) => {
      // The response sets the sandbox cookie on the browser context, so the page uses the same sandbox.
      const created = await ok(await context.request.post('/api/sandbox'));
      const { id } = (await created.json()) as { id: string };

      if (acceptCookies) {
        await context.addInitScript(() => localStorage.setItem('tb_cookie_choice', 'essential'));
      }

      await use({
        id,
        async setSwitches(patch) {
          await ok(await context.request.put('/api/sandbox/switches', { data: patch }));
        },
        async addToBasket(bakeId, quantity = 1, optionId) {
          const response = await ok(await context.request.post('/api/basket/items', { data: { bakeId, quantity, optionId } }));
          return (await response.json()) as Basket;
        },
        async loginAs(role) {
          const { email, password } = accounts[role];
          const response = await ok(await context.request.post('/api/auth/login', { data: { email, password } }));
          return ((await response.json()) as { user: User }).user;
        },
      });

      await context.request.delete('/api/sandbox');
    },
    { auto: true },
  ],
});

export { expect };
