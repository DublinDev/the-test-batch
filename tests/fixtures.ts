import { test as base, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { SEEDED_ACCOUNTS } from '../server/accounts';
import type { Switches } from '../shared/switches';
import type { Basket, CollectionOptions, Order, User } from '../shared/types';
import { AccountPage } from './page-objects/account.page';
import { AdminPage } from './page-objects/admin.page';
import { BakeDetailPage } from './page-objects/bake-detail.page';
import { BakesPage } from './page-objects/bakes.page';
import { BasketPage } from './page-objects/basket.page';
import { CheckoutPage } from './page-objects/checkout.page';
import { CookieBanner } from './page-objects/components/cookie-banner';
import { NewsletterPopup } from './page-objects/components/newsletter-popup';
import { SiteFooter } from './page-objects/components/site-footer';
import { SiteHeader } from './page-objects/components/site-header';
import { SwitchPanel } from './page-objects/components/switch-panel';
import { TestToolbar } from './page-objects/components/test-toolbar';
import { Toasts } from './page-objects/components/toasts';
import { ControlPage } from './page-objects/control.page';
import { HomePage } from './page-objects/home.page';
import { InboxPage } from './page-objects/inbox.page';
import { LoginPage } from './page-objects/login.page';
import { OrderPage } from './page-objects/order.page';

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
  /** Place an order for whatever is in the basket, without touching the UI. */
  placeOrder(details?: Partial<Record<'name' | 'email' | 'phone' | 'cakeMessage' | 'shop' | 'date' | 'time', string>>): Promise<Order>;
}

interface Fixtures {
  /** The cookie banner is dismissed before each test unless a test opts out with test.use({ acceptCookies: false }). */
  acceptCookies: boolean;
  sandbox: Sandbox;
  /** API client that shares cookies, and therefore the sandbox and the session, with the page. */
  api: APIRequestContext;
}

/** One page object per page, and one per piece of layout that every page shares. A test asks for the ones it needs. */
interface PageObjects {
  homePage: HomePage;
  bakesPage: BakesPage;
  bakeDetailPage: BakeDetailPage;
  basketPage: BasketPage;
  checkoutPage: CheckoutPage;
  orderPage: OrderPage;
  loginPage: LoginPage;
  accountPage: AccountPage;
  adminPage: AdminPage;
  inboxPage: InboxPage;
  controlPage: ControlPage;

  testTools: TestToolbar;
  switchPanel: SwitchPanel;
  header: SiteHeader;
  footer: SiteFooter;
  toasts: Toasts;
  cookieBanner: CookieBanner;
  newsletterPopup: NewsletterPopup;
}

async function ok(response: APIResponse): Promise<APIResponse> {
  expect(response.ok(), `${response.url()} answered ${response.status()}: ${await response.text()}`).toBeTruthy();
  return response;
}

export const test = base.extend<Fixtures & PageObjects>({
  acceptCookies: [true, { option: true }],

  api: async ({ context }, use) => {
    await use(context.request);
  },

  /**
   * Every test gets its own sandbox: its own basket, sessions and switches.
   * Tests can run in parallel, in any order, and never see each other's data.
   */
  sandbox: [
    async ({ context, acceptCookies }, use, testInfo) => {
      // The response sets the sandbox cookie on the browser context, so the page uses the same sandbox.
      // The sandbox is told which attempt this is, so the "api-fails-first-attempts" switch can stop failing on a retry.
      const created = await ok(await context.request.post('/api/sandbox', { data: { attempt: testInfo.retry } }));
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
        async placeOrder(details = {}) {
          const options = (await (await ok(await context.request.get('/api/collection'))).json()) as CollectionOptions;
          const data = {
            name: 'Casey Customer',
            email: accounts.customer.email,
            phone: '087 123 4567',
            cakeMessage: '',
            shop: options.shops[0].id,
            date: options.days[0].date,
            time: options.times[1],
            // The API accepts any well-formed token, so tests do not need to drive the payment form.
            paymentToken: `tok_${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`,
            cardLast4: '4242',
            ...details,
          };
          return (await (await ok(await context.request.post('/api/orders', { data }))).json()) as Order;
        },
      });

      await context.request.delete('/api/sandbox');
    },
    { auto: true },
  ],

  // Page objects. Each one is built only for a test that asks for it.
  homePage: ({ page }, use) => use(new HomePage(page)),
  bakesPage: ({ page }, use) => use(new BakesPage(page)),
  bakeDetailPage: ({ page }, use) => use(new BakeDetailPage(page)),
  basketPage: ({ page }, use) => use(new BasketPage(page)),
  checkoutPage: ({ page }, use) => use(new CheckoutPage(page)),
  orderPage: ({ page }, use) => use(new OrderPage(page)),
  loginPage: ({ page }, use) => use(new LoginPage(page)),
  accountPage: ({ page }, use) => use(new AccountPage(page)),
  adminPage: ({ page }, use) => use(new AdminPage(page)),
  inboxPage: ({ page }, use) => use(new InboxPage(page)),
  controlPage: ({ page }, use) => use(new ControlPage(page)),

  testTools: ({ page }, use) => use(new TestToolbar(page)),
  switchPanel: ({ page }, use) => use(new SwitchPanel(page)),
  header: ({ page }, use) => use(new SiteHeader(page)),
  footer: ({ page }, use) => use(new SiteFooter(page)),
  toasts: ({ page }, use) => use(new Toasts(page)),
  cookieBanner: ({ page }, use) => use(new CookieBanner(page)),
  newsletterPopup: ({ page }, use) => use(new NewsletterPopup(page)),
});

export { expect };
