import type { Locator, Page } from '@playwright/test';

/** /control: the bug and chaos switches for this sandbox. */
export class ControlPage {
  private readonly page: Page;

  readonly summary: Locator;
  readonly resetButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // "All switches are off.", "1 switch is on." and so on.
    this.summary = page.getByRole('region', { name: 'Your sandbox' }).getByRole('status');
    this.resetButton = page.getByRole('button', { name: 'Reset my sandbox' });
  }

  async goto() {
    await this.page.goto('/control');
  }

  /** A switch that is either on or off. */
  toggle(name: string): Locator {
    return this.page.getByRole('switch', { name });
  }

  /** A switch with a list of settings, such as "API delay". */
  choice(name: string): Locator {
    return this.page.getByLabel(name);
  }

  async turnOn(name: string) {
    await this.toggle(name).check();
  }

  async choose(name: string, setting: string) {
    await this.choice(name).selectOption({ label: setting });
  }

  async reset() {
    await this.resetButton.click();
  }
}
