import type { Locator, Page } from '@playwright/test';

/**
 * The newsletter popup. It exists only with the "newsletter-popup" switch on,
 * and then it opens at a random moment in the first six seconds of every page and covers everything.
 */
export class NewsletterPopup {
  readonly dialog: Locator;

  constructor(page: Page) {
    this.dialog = page.getByRole('dialog', { name: 'Get 10% off your first batch' });
  }

  async close() {
    await this.dialog.getByRole('button', { name: 'Close' }).click();
  }
}
