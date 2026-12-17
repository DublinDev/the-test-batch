import { expect, test } from './fixtures';

/**
 * The stock on a bake page comes from its own API call, and the real number changes every ten minutes.
 * These tests decide the answer themselves with page.route(), through the page object.
 * examples/mock-the-stock shows the same thing with nothing hidden.
 */
test.describe('stock on a bake page', () => {
  test('shows "In stock" when there are plenty', async ({ bakeDetailPage }) => {
    await bakeDetailPage.stockIs('butter-croissant', 6);
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('In stock');
    await expect(bakeDetailPage.addToBasketButton).toBeEnabled();
  });

  for (const available of [5, 1]) {
    test(`shows "Only ${available} left" when there are ${available}`, async ({ bakeDetailPage }) => {
      await bakeDetailPage.stockIs('butter-croissant', available);
      await bakeDetailPage.goto('butter-croissant');
      await expect(bakeDetailPage.stock).toHaveText(`Only ${available} left`);
      await expect(bakeDetailPage.addToBasketButton).toBeEnabled();
    });
  }

  test('an out of stock bake cannot be added, from either button', async ({ page, bakeDetailPage }) => {
    await bakeDetailPage.stockIs('butter-croissant', 0);
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('Out of stock');
    await expect(bakeDetailPage.addToBasketButton).toBeDisabled();

    await page.mouse.wheel(0, 2000);
    await expect(bakeDetailPage.quickAddButton).toBeDisabled();
  });

  test('stock is checked again for each bake', async ({ bakeDetailPage }) => {
    await bakeDetailPage.stockIs('butter-croissant', 0);
    await bakeDetailPage.stockIs('seeded-rye', 2);
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('Out of stock');

    await bakeDetailPage.goto('seeded-rye');
    await expect(bakeDetailPage.stock).toHaveText('Only 2 left');
    await expect(bakeDetailPage.addToBasketButton).toBeEnabled();
  });

  test('a failed stock check does not stop the sale', async ({ bakeDetailPage, header }) => {
    await bakeDetailPage.stockCheckFails('butter-croissant');
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('We could not check the stock just now.');
    await expect(bakeDetailPage.heading).toHaveText('Butter Croissant');

    await bakeDetailPage.addToBasket();
    await expect(header.basketCount).toHaveText(/^1/);
  });

  test('"Check again" asks once more and shows the answer', async ({ bakeDetailPage }) => {
    await bakeDetailPage.stockIs('butter-croissant', 3);
    // The newest route is tried first, so the first check fails and the second reaches the mock above.
    await bakeDetailPage.stockCheckFails('butter-croissant', { times: 1 });
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('We could not check the stock just now.');

    await bakeDetailPage.checkStockAgain();
    await expect(bakeDetailPage.stock).toHaveText('Only 3 left');
    await expect(bakeDetailPage.checkStockAgainButton).toBeHidden();
  });

  test('an answer that makes no sense is treated as a failed check', async ({ page, bakeDetailPage }) => {
    await page.route('**/api/stock/butter-croissant', (route) => route.fulfill({ json: { slug: 'butter-croissant', available: 'lots' } }));
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText('We could not check the stock just now.');
  });

  test('the real stock check answers with one of the in-stock states', async ({ bakeDetailPage }) => {
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.stock).toHaveText(/^(In stock|Only [1-5] left)$/);
  });
});
