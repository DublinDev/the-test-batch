import { expect, test } from './fixtures';

// Bake ids are fixed seed data: 1 is the Butter Croissant, 4 the Cinnamon Knot, 6 the Country Sourdough.
test.describe('basket', () => {
  test('starts empty', async ({ basketPage }) => {
    await basketPage.goto();
    await expect(basketPage.emptyHeading).toBeVisible();
  });

  test.describe('with three bakes in it', () => {
    test.beforeEach(async ({ basketPage, sandbox }) => {
      // Arrange through the API. It is faster and less fragile than clicking through the shop.
      await sandbox.addToBasket(1, 2);
      await sandbox.addToBasket(4, 3);
      await sandbox.addToBasket(6, 1);
      await basketPage.goto();
    });

    test('lists each line with its total', async ({ basketPage }) => {
      await expect(basketPage.rows).toHaveCount(3);

      await expect(basketPage.row('Cinnamon Knot').lineTotal).toHaveText('€10.20');
      await expect(basketPage.total).toHaveText('€22.50');
    });

    test('changing a quantity updates the totals', async ({ basketPage }) => {
      const croissants = basketPage.row('Butter Croissant');
      await croissants.setQuantity(5);

      await expect(croissants.lineTotal).toHaveText('€14.50');
      await expect(basketPage.total).toHaveText('€31.20');
    });

    test('removes one row and leaves the others alone', async ({ basketPage }) => {
      await basketPage.row('Cinnamon Knot').remove();

      await expect(basketPage.row('Cinnamon Knot').root).toHaveCount(0);
      await expect(basketPage.row('Butter Croissant').root).toBeVisible();
      await expect(basketPage.total).toHaveText('€12.30');
    });

    test('can be emptied in one go', async ({ basketPage }) => {
      await basketPage.empty();
      await expect(basketPage.emptyHeading).toBeVisible();
    });
  });
});
