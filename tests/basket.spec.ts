import { expect, test } from './fixtures';

// Bake ids are fixed seed data: 1 is the Butter Croissant, 4 the Cinnamon Knot, 6 the Country Sourdough.
test.describe('basket', () => {
  test('starts empty', async ({ page }) => {
    await page.goto('/basket');
    await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible();
  });

  test.describe('with three bakes in it', () => {
    test.beforeEach(async ({ page, sandbox }) => {
      // Arrange through the API. It is faster and less fragile than clicking through the shop.
      await sandbox.addToBasket(1, 2);
      await sandbox.addToBasket(4, 3);
      await sandbox.addToBasket(6, 1);
      await page.goto('/basket');
    });

    test('lists each line with its total', async ({ page }) => {
      const rows = page.getByRole('row').filter({ has: page.getByRole('cell') });
      await expect(rows).toHaveCount(3);

      const knots = page.getByRole('row', { name: /Cinnamon Knot/ });
      await expect(knots.getByTestId('line-total')).toHaveText('€10.20');
      await expect(page.getByTestId('basket-total')).toHaveText('€22.50');
    });

    test('changing a quantity updates the totals', async ({ page }) => {
      const croissants = page.getByRole('row', { name: /Butter Croissant/ });
      await croissants.getByRole('spinbutton', { name: 'Quantity' }).fill('5');
      await croissants.getByRole('spinbutton', { name: 'Quantity' }).press('Enter');

      await expect(croissants.getByTestId('line-total')).toHaveText('€14.50');
      await expect(page.getByTestId('basket-total')).toHaveText('€31.20');
    });

    test('removes one row and leaves the others alone', async ({ page }) => {
      // Every row has a "Remove" button, so scope to the row first.
      await page.getByRole('row', { name: /Cinnamon Knot/ }).getByRole('button', { name: 'Remove' }).click();

      await expect(page.getByRole('row', { name: /Cinnamon Knot/ })).toHaveCount(0);
      await expect(page.getByRole('row', { name: /Butter Croissant/ })).toBeVisible();
      await expect(page.getByTestId('basket-total')).toHaveText('€12.30');
    });

    test('can be emptied in one go', async ({ page }) => {
      await page.getByRole('button', { name: 'Empty basket' }).click();
      await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible();
    });
  });
});
