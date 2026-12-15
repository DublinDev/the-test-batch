import type { Locator, Page } from '@playwright/test';

/** The footer at the bottom of every page. */
export class SiteFooter {
  private readonly footer: Locator;

  constructor(page: Page) {
    this.footer = page.getByRole('contentinfo');
  }

  link(name: string): Locator {
    return this.footer.getByRole('link', { name });
  }
}
