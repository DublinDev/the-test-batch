import type { Locator, Page } from '@playwright/test';

/** /orders/:number: the thank-you page straight after ordering, and the order's details afterwards. */
export class OrderPage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly orderNumber: Locator;

  constructor(page: Page) {
    this.page = page;

    this.heading = page.getByRole('heading', { level: 1 });
    this.orderNumber = page.getByTestId('order-number');
  }

  /** The row for one bake in the order. */
  itemRow(bakeName: string): Locator {
    return this.page.getByRole('row', { name: bakeName });
  }
}
