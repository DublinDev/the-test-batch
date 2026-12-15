import type { Locator, Page } from '@playwright/test';

/** The short messages that slide in after an action, such as "Cinnamon Knot added to your basket." */
export class Toasts {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * The toast that contains this text.
   * A toast removes itself after four seconds, so assert on it straight after the action that causes it.
   */
  message(text: string | RegExp): Locator {
    // Some pages have a second status region, such as the result count on the listing. The text tells them apart.
    return this.page.getByRole('status').getByText(text);
  }

  /** The whole toast around that message, for checking how it is drawn and how it moves. */
  box(text: string | RegExp): Locator {
    return this.message(text).locator('..');
  }
}
