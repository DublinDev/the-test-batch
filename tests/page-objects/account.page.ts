import type { Locator, Page } from '@playwright/test';

/** /account: who is signed in, and the orders they have placed. */
export class AccountPage {
  private readonly page: Page;

  readonly welcomeHeading: Locator;
  readonly signOutButton: Locator;
  readonly orderRows: Locator;

  constructor(page: Page) {
    this.page = page;

    this.welcomeHeading = page.getByRole('heading', { name: /^Welcome back/ });
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });
    // The header row has column headers instead of cells, so this leaves it out.
    this.orderRows = this.ordersTable().getByRole('row').filter({ has: page.getByRole('cell') });
  }

  async goto() {
    await this.page.goto('/account');
  }

  /** The row for one order. Every row has a "View" link, so find the row by its order number first. */
  orderRow(orderNumber: string): Locator {
    return this.ordersTable().getByRole('row', { name: orderNumber });
  }

  async viewOrder(orderNumber: string) {
    await this.orderRow(orderNumber).getByRole('link', { name: 'View' }).click();
  }

  async signOut() {
    await this.signOutButton.click();
  }

  private ordersTable(): Locator {
    return this.page.getByRole('table', { name: 'Your orders' });
  }
}
