import type { Locator, Page } from '@playwright/test';

/** /inbox: every email the site has sent from this sandbox, and one message once it is opened. */
export class InboxPage {
  private readonly page: Page;

  readonly emptyHeading: Locator;
  readonly messageHeading: Locator;
  readonly message: Locator;

  constructor(page: Page) {
    this.page = page;

    this.emptyHeading = page.getByRole('heading', { name: 'No messages yet' });
    // An opened message: its subject is the page heading, and the rest is inside the article.
    this.messageHeading = page.getByRole('heading', { level: 1 });
    this.message = page.getByRole('article');
  }

  async goto() {
    await this.page.goto('/inbox');
  }

  async openMessage(subject: string) {
    await this.page.getByRole('link', { name: subject }).click();
  }
}
