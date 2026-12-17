import type { Locator, Page } from '@playwright/test';

/** /bakes/:slug: one bake, with a size, a quantity and three tabs. */
export class BakeDetailPage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly sizeSelect: Locator;
  readonly quantity: Locator;
  readonly increaseQuantityButton: Locator;
  readonly price: Locator;
  readonly stock: Locator;
  readonly checkStockAgainButton: Locator;
  readonly addToBasketButton: Locator;
  readonly quickAddBar: Locator;
  readonly quickAddButton: Locator;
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
    this.stock = page.getByTestId('stock-status');
    this.checkStockAgainButton = page.getByRole('button', { name: 'Check again' });

    // The page has this button twice. The main one, beside the price, comes first.
    // The second is in the "Quick add" bar, which shows only once a visitor has scrolled past the main one.
    // While the bar is hidden a role locator finds one button, and once it shows it finds two, so say which.
    this.addToBasketButton = page.getByRole('button', { name: 'Add to basket' }).first();
    this.quickAddBar = page.getByRole('region', { name: 'Quick add' });
    this.quickAddButton = this.quickAddBar.getByRole('button', { name: 'Add to basket' });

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

  /**
   * Decides what the stock check answers, for this page only. Call it before goto().
   * The real number changes every ten minutes, so a test that cares about stock sets it here.
   */
  async stockIs(slug: string, available: number) {
    await this.page.route(`**/api/stock/${slug}`, (route) => route.fulfill({ json: { slug, available } }));
  }

  /** Makes the stock check fail with a server error. Call it before goto(). */
  async stockCheckFails(slug: string, { times }: { times?: number } = {}) {
    await this.page.route(`**/api/stock/${slug}`, (route) => route.fulfill({ status: 500, json: { error: { code: 'server-error', message: 'Mocked failure.' } } }), { times });
  }

  async checkStockAgain() {
    await this.checkStockAgainButton.click();
  }

  async addToBasket() {
    await this.addToBasketButton.click();
  }

  /** Adds to the basket from the bar at the bottom of the screen. */
  async quickAdd() {
    await this.quickAddButton.click();
  }
}
