import { expect, test } from '@playwright/test';

/** Sorting the bakes by price, low to high, and checking the prices really go up. */
async function pricesAfterSorting(page: import('@playwright/test').Page) {
  await page.goto('/bakes');
  await page.getByLabel('Sort by').selectOption({ label: 'Price: low to high' });
  // Wait for the results to finish loading before reading them.
  await expect(page.getByRole('region', { name: 'Results' })).toHaveAttribute('aria-busy', 'false');
  const prices = await page.getByTestId('bake-price').allTextContents();
  return prices.map((text) => Number(text.replace('€', '')));
}

test('sorts by price, low to high', async ({ page }) => {
  const prices = await pricesAfterSorting(page);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test('catches the "sort-does-not-sort" bug', async ({ page }) => {
  // Turns the bug on for this test's sandbox only. Nothing else is affected.
  await page.request.put('/api/sandbox/switches', { data: { 'sort-does-not-sort': true } });

  // Fails on purpose: the dropdown changes, but the order of the bakes does not.
  const prices = await pricesAfterSorting(page);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});
