import type { Locator, Page } from '@playwright/test';

/**
 * The cookie banner along the bottom of the page.
 * Most tests never see it: the sandbox fixture stores a choice first, unless a test uses acceptCookies: false.
 */
export class CookieBanner {
  readonly banner: Locator;

  constructor(page: Page) {
    this.banner = page.getByRole('region', { name: 'Cookies' });
  }

  async chooseOnlyEssential() {
    await this.banner.getByRole('button', { name: 'Only essential' }).click();
  }
}
