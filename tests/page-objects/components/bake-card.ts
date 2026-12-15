import type { Locator } from '@playwright/test';

/** One bake in a grid, on the home page or the listing. */
export class BakeCard {
  readonly root: Locator;
  readonly image: Locator;
  readonly addToBasketButton: Locator;

  constructor(root: Locator) {
    this.root = root;
    // The picture is decoration, with empty alt text, so it has no role or name to find it by.
    this.image = root.locator('img');
    this.addToBasketButton = root.getByRole('button', { name: 'Add to basket' });
  }

  async addToBasket() {
    await this.addToBasketButton.click();
  }
}
