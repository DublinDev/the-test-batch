import type { Locator } from '@playwright/test';

/** One bake in a grid, on the home page or the listing. */
export class BakeCard {
  readonly root: Locator;
  readonly addToBasketButton: Locator;

  constructor(root: Locator) {
    this.root = root;
    this.addToBasketButton = root.getByRole('button', { name: 'Add to basket' });
  }

  async addToBasket() {
    await this.addToBasketButton.click();
  }
}
