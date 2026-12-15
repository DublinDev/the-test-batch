import type { Locator, Page } from '@playwright/test';

/** /basket: one row per bake, with a quantity that can be changed. */
export class BasketPage {
  private readonly page: Page;

  readonly emptyHeading: Locator;
  readonly rows: Locator;
  readonly total: Locator;
  readonly emptyBasketButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.emptyHeading = page.getByRole('heading', { name: 'Your basket is empty' });
    // The header row has column headers instead of cells, so this leaves it out.
    this.rows = page.getByRole('row').filter({ has: page.getByRole('cell') });
    this.total = page.getByTestId('basket-total');
    this.emptyBasketButton = page.getByRole('button', { name: 'Empty basket' });
  }

  async goto() {
    await this.page.goto('/basket');
  }

  /** The row for one bake. Every row has the same field and button, so pick the row first. */
  row(bakeName: string): BasketRow {
    return new BasketRow(this.page.getByRole('row', { name: bakeName }));
  }

  async empty() {
    await this.emptyBasketButton.click();
  }
}

/** One line of the basket. */
export class BasketRow {
  readonly root: Locator;
  readonly quantity: Locator;
  readonly lineTotal: Locator;
  readonly removeButton: Locator;

  constructor(root: Locator) {
    this.root = root;
    this.quantity = root.getByRole('spinbutton', { name: 'Quantity' });
    this.lineTotal = root.getByTestId('line-total');
    this.removeButton = root.getByRole('button', { name: 'Remove' });
  }

  /** The basket saves a new quantity when Enter is pressed or the field loses focus. */
  async setQuantity(quantity: number) {
    await this.quantity.fill(String(quantity));
    await this.quantity.press('Enter');
  }

  async remove() {
    await this.removeButton.click();
  }
}
