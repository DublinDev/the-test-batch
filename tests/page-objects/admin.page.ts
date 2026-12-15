import type { Locator, Page } from '@playwright/test';

/** /admin: every order and every bake. Staff only. */
export class AdminPage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly bakeRows: Locator;

  constructor(page: Page) {
    this.page = page;

    // "Admin" for staff, "Staff only" for everyone else.
    this.heading = page.getByRole('heading', { level: 1 });
    // The header row has column headers instead of cells, so this leaves it out.
    this.bakeRows = page.getByRole('table', { name: 'All bakes' }).getByRole('row').filter({ has: page.getByRole('cell') });
  }

  async goto() {
    await this.page.goto('/admin');
  }

  /** The row for one order. Every row has the same status field, so find the row by its order number first. */
  orderRow(orderNumber: string): Locator {
    return this.page.getByRole('table', { name: 'Orders' }).getByRole('row', { name: orderNumber });
  }

  async setOrderStatus(orderNumber: string, status: string) {
    await this.orderRow(orderNumber).getByLabel('Status').selectOption({ label: status });
  }
}
