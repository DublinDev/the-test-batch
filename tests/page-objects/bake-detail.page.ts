import type { Locator, Page } from '@playwright/test';

/** /bakes/:slug: one bake, with a size, a quantity and three tabs. */
export class BakeDetailPage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly sizeSelect: Locator;
  readonly quantity: Locator;
  readonly increaseQuantityButton: Locator;
  readonly price: Locator;
  readonly addToBasketButton: Locator;
  readonly visiblePanel: Locator;
  readonly allPanels: Locator;
  readonly reviews: Locator;

  constructor(page: Page) {
    this.page = page;

    this.heading = page.getByRole('heading', { level: 1 });
    this.sizeSelect = page.getByLabel('Size');
    // The buttons either side are named "Decrease quantity" and "Increase quantity", so the field needs an exact match.
    this.quantity = page.getByLabel('Quantity', { exact: true });
    this.increaseQuantityButton = page.getByRole('button', { name: 'Increase quantity' });
    this.price = page.getByTestId('detail-price');
    this.addToBasketButton = page.getByRole('button', { name: 'Add to basket' });

    // All three panels are always in the page. Role locators leave out the hidden ones unless asked not to.
    this.visiblePanel = page.getByRole('tabpanel');
    this.allPanels = page.getByRole('tabpanel', { includeHidden: true });
    this.reviews = this.panel(/Reviews/).getByRole('listitem');
  }

  /** Opens a bake by the last part of its address, for example goto('butter-croissant'). */
  async goto(slug: string) {
    await this.page.goto(`/bakes/${slug}`);
  }

  tab(name: string | RegExp): Locator {
    return this.page.getByRole('tab', { name });
  }

  /** The panel that belongs to a tab. It is found only while its tab is selected. */
  panel(name: string | RegExp): Locator {
    return this.page.getByRole('tabpanel', { name });
  }

  /** The "Yes" or "No" beside one allergen, on the Allergens tab. */
  allergen(name: string): Locator {
    return this.panel('Allergens').getByRole('row', { name }).getByRole('cell');
  }

  async openTab(name: string) {
    await this.tab(name).click();
  }

  async chooseSize(label: string) {
    await this.sizeSelect.selectOption({ label });
  }

  async setQuantity(quantity: number) {
    await this.quantity.fill(String(quantity));
  }

  async increaseQuantity() {
    await this.increaseQuantityButton.click();
  }

  async addToBasket() {
    await this.addToBasketButton.click();
  }
}
