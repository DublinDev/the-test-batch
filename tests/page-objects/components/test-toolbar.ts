import type { Locator, Page } from '@playwright/test';

/** The "Test tools" strip above the shop header, on every page and every screen size. */
export class TestToolbar {
  readonly links: Locator;
  readonly switchesButton: Locator;
  readonly repoLink: Locator;

  constructor(page: Page) {
    const toolbar = page.getByRole('navigation', { name: 'Test tools' });

    this.links = toolbar.getByRole('link');
    // Opens the "Live switches" panel. See switch-panel.ts for the panel itself.
    this.switchesButton = toolbar.getByRole('button', { name: /Live switches/ });
    this.repoLink = toolbar.getByRole('link', { name: 'Code on GitHub' });
  }
}
