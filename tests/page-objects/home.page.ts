import type { Locator, Page } from '@playwright/test';

/** /: the welcome and three featured bakes. */
export class HomePage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly featuredCards: Locator;

  constructor(page: Page) {
    this.page = page;

    this.heading = page.getByRole('heading', { level: 1 });
    this.featuredCards = page.getByRole('region', { name: 'Featured bakes' }).getByRole('article');
  }

  async goto() {
    await this.page.goto('/');
  }
}
