import type { Locator, Page } from '@playwright/test';

/** The "Test tools" strip above the shop header, on every page and every screen size. */
export class TestToolbar {
  readonly links: Locator;
  readonly controlLink: Locator;
  readonly repoLink: Locator;

  constructor(page: Page) {
    const toolbar = page.getByRole('navigation', { name: 'Test tools' });

    this.links = toolbar.getByRole('link');
    this.controlLink = toolbar.getByRole('link', { name: 'Control' });
    this.repoLink = toolbar.getByRole('link', { name: 'Code on GitHub' });
  }

  async openControl() {
    await this.controlLink.click();
  }
}
