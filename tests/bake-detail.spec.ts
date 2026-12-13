import { expect, test } from './fixtures';

test.describe('bake detail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/bakes/butter-croissant');
    await expect(page.getByRole('heading', { level: 1, name: 'Butter Croissant' })).toBeVisible();
  });

  test('only the selected tab panel is visible, though all three are in the DOM', async ({ page }) => {
    const panels = page.getByRole('tabpanel', { includeHidden: true });
    await expect(panels).toHaveCount(3);
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await expect(page.getByRole('tabpanel')).toContainText('laminated with cultured butter');

    await page.getByRole('tab', { name: 'Allergens' }).click();
    await expect(page.getByRole('tab', { name: 'Allergens' })).toHaveAttribute('aria-selected', 'true');
    const allergens = page.getByRole('tabpanel', { name: 'Allergens' });
    await expect(allergens.getByRole('row', { name: 'Gluten' }).getByRole('cell')).toHaveText('Yes');
    await expect(allergens.getByRole('row', { name: 'Nuts' }).getByRole('cell')).toHaveText('No');

    // The description text still exists. It is just hidden.
    await expect(page.getByText('laminated with cultured butter')).toBeHidden();
  });

  test('tabs can be changed with the arrow keys', async ({ page }) => {
    await page.getByRole('tab', { name: 'Description' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Reviews/ })).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: /Reviews/ }).getByRole('listitem')).toHaveCount(3);
  });

  test('the price follows the size and quantity', async ({ page }) => {
    const price = page.getByTestId('detail-price');
    await expect(price).toHaveText('€2.90');

    await page.getByLabel('Size').selectOption({ label: 'Box of 6' });
    await expect(price).toHaveText('€15.65');

    await page.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(page.getByLabel('Quantity', { exact: true })).toHaveValue('2');
    await expect(price).toHaveText('€31.30');
  });

  test('adds the chosen size and quantity to the basket', async ({ page, api }) => {
    await page.getByLabel('Size').selectOption({ label: 'Box of 4' });
    await page.getByLabel('Quantity', { exact: true }).fill('3');
    await page.getByRole('button', { name: 'Add to basket' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'added' })).toContainText('3 × Butter Croissant (Box of 4)');

    // Check the effect through the API as well as the screen.
    const basket = await (await api.get('/api/basket')).json();
    expect(basket.items).toEqual([expect.objectContaining({ name: 'Butter Croissant', optionId: 'box-4', quantity: 3 })]);
  });

  test('a bake that does not exist shows a friendly message', async ({ page }) => {
    await page.goto('/bakes/garlic-doughnut');
    await expect(page.getByRole('heading', { name: 'We do not bake that one' })).toBeVisible();
  });
});
