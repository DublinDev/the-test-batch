import type { Locator, Page } from '@playwright/test';

/** The header at the top of every page. */
export class SiteHeader {
  readonly basketCount: Locator;

  constructor(page: Page) {
    // The menu is in the page twice: once for wide screens and once in the drawer for narrow ones.
    // Both copies have the same test id, so keep the one a visitor can see.
    this.basketCount = page.getByTestId('basket-count').filter({ visible: true });
  }
}
