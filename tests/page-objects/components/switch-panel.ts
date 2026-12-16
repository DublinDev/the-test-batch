import type { Locator, Page } from '@playwright/test';

/**
 * The "Live switches" panel that slides out beside any page. It holds the same switches as /control.
 * It is only in the page while it is open.
 */
export class SwitchPanel {
  readonly openButton: Locator;
  readonly panel: Locator;
  readonly summary: Locator;
  readonly resetButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.openButton = page.getByRole('navigation', { name: 'Test tools' }).getByRole('button', { name: /Live switches/ });
    this.panel = page.getByRole('complementary', { name: 'Live switches' });

    // "All switches are off.", "1 switch is on." and so on.
    this.summary = this.panel.getByRole('status');
    this.resetButton = this.panel.getByRole('button', { name: 'Reset all' });
    this.closeButton = this.panel.getByRole('button', { name: 'Close live switches' });
  }

  async open() {
    await this.openButton.click();
  }

  async close() {
    await this.closeButton.click();
  }

  /** A switch that is either on or off. */
  toggle(name: string): Locator {
    return this.panel.getByRole('switch', { name });
  }

  /** A switch with a list of settings, such as "API delay". */
  choice(name: string): Locator {
    return this.panel.getByLabel(name);
  }

  async turnOn(name: string) {
    await this.toggle(name).check();
  }

  async turnOff(name: string) {
    await this.toggle(name).uncheck();
  }

  async choose(name: string, setting: string) {
    await this.choice(name).selectOption({ label: setting });
  }
}
