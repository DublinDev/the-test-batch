import { expect, test } from './fixtures';

test.describe('bakes listing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/bakes');
  });

  test('shows the first six of sixteen bakes', async ({ page }) => {
    await expect(page.getByTestId('result-count')).toHaveText('16 bakes');
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByRole('article').first().getByRole('heading')).toHaveText('Butter Croissant');
  });

  test('search waits for a pause in typing, then filters', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search bakes' }).fill('croissant');

    // No sleep needed: the assertion retries until the debounced search has come back.
    await expect(page.getByTestId('result-count')).toHaveText('3 bakes');
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(['Butter Croissant', 'Almond Croissant', 'Pain au Chocolat']);
    await expect(page).toHaveURL(/q=croissant/);
  });

  test('a search with no matches explains itself', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search bakes' }).fill('pizza');
    await expect(page.getByRole('heading', { name: 'No bakes match your search' })).toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('result-count')).toHaveText('16 bakes');
    await expect(page.getByRole('searchbox', { name: 'Search bakes' })).toHaveValue('');
  });

  test('category and dietary filters combine', async ({ page }) => {
    await page.getByRole('radio', { name: 'Bread' }).check();
    await expect(page.getByTestId('result-count')).toHaveText('5 bakes');

    await page.getByRole('checkbox', { name: 'Gluten free' }).check();
    await expect(page.getByTestId('result-count')).toHaveText('1 bake');
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(['Gluten Free Oat Loaf']);
  });

  test('sorts by price, low to high', async ({ page }) => {
    await page.getByLabel('Sort by').selectOption({ label: 'Price: low to high' });
    await expect(page.getByRole('article').first().getByRole('heading')).toHaveText('Almond Shortbread');

    const prices = (await page.getByTestId('bake-price').allTextContents()).map((text) => Number(text.replace('€', '')));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('pages through the results', async ({ page }) => {
    const pagination = page.getByRole('navigation', { name: 'Pagination' });
    await expect(pagination.getByRole('button', { name: 'Previous' })).toBeDisabled();

    await pagination.getByRole('button', { name: 'Page 3' }).click();
    await expect(page.getByRole('article')).toHaveCount(4);
    await expect(pagination.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
    await expect(pagination.getByRole('button', { name: 'Next' })).toBeDisabled();
    await expect(page).toHaveURL(/page=3/);
  });

  test('adds one particular bake from a grid of identical buttons', async ({ page }) => {
    // Six cards, six "Add to basket" buttons. Pick the card first, then the button inside it.
    await expect(page.getByRole('button', { name: 'Add to basket' })).toHaveCount(6);
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Cinnamon Knot' }) });
    await card.getByRole('button', { name: 'Add to basket' }).click();

    // The toast removes itself after four seconds, so assert on it straight away.
    await expect(page.getByRole('status').filter({ hasText: 'added to your basket' })).toHaveText(/Cinnamon Knot added to your basket\./);
    await expect(page.getByTestId('basket-count').filter({ visible: true })).toHaveText(/^1/);
  });

  test('filters can be opened straight from a link', async ({ page }) => {
    await page.goto('/bakes?category=cakes&sort=name');
    await expect(page.getByRole('radio', { name: 'Cakes' })).toBeChecked();
    await expect(page.getByLabel('Sort by')).toHaveValue('name');
    await expect(page.getByRole('article').getByRole('heading')).toHaveText([
      'Carrot and Walnut Cake',
      'Chocolate Celebration Cake',
      'Lemon Drizzle Cake',
      'Vegan Chocolate Brownie',
    ]);
  });
});
