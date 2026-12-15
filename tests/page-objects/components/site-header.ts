import type { Locator, Page } from '@playwright/test';

/** The header at the top of every page: the shop menu on a wide screen, and the drawer that replaces it on a narrow one. */
export class SiteHeader {
  readonly mainNav: Locator;
  readonly drawer: Locator;
  readonly menuButton: Locator;
  readonly basketLinkCopies: Locator;
  readonly basketLink: Locator;
  readonly basketCount: Locator;
  readonly lateBanner: Locator;

  constructor(page: Page) {
    this.mainNav = page.getByRole('navigation', { name: 'Main' });
    this.drawer = page.getByRole('navigation', { name: 'Mobile' });
    this.menuButton = page.getByRole('button', { name: 'Menu' });

    // The menu is in the page twice: once in the header and once in the drawer.
    // Both copies have the same test ids, so keep the one a visitor can see.
    this.basketLinkCopies = page.getByTestId('basket-link');
    this.basketLink = this.basketLinkCopies.filter({ visible: true });
    this.basketCount = page.getByTestId('basket-count').filter({ visible: true });

    // Only with the "late-banner" switch on. It arrives under the header about a second after the page.
    this.lateBanner = page.getByText('Free collection on every order this week.');
  }

  /** A link in the shop menu on a wide screen. */
  link(name: string): Locator {
    return this.mainNav.getByRole('link', { name });
  }

  /** The same link in the drawer on a narrow screen. */
  drawerLink(name: string): Locator {
    return this.drawer.getByRole('link', { name });
  }

  async goTo(name: string) {
    await this.link(name).click();
  }

  async openBasket() {
    await this.basketLink.click();
  }

  async openMenu() {
    await this.menuButton.click();
  }

  async goToFromDrawer(name: string) {
    await this.drawerLink(name).click();
  }
}
