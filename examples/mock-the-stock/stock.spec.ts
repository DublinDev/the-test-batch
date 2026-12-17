import { expect, test, type Page } from '@playwright/test';

/**
 * The bake page asks GET /api/stock/butter-croissant how many croissants are left.
 * The real answer changes every ten minutes and is never zero, so a test cannot wait for the state it wants.
 * page.route() lets the test answer that one request itself. Everything else on the page is still the real site.
 */
const STOCK_CALL = '**/api/stock/butter-croissant';

/** Answers the stock request with a number the test chose. */
async function mockStock(page: Page, available: number) {
  await page.route(STOCK_CALL, (route) => route.fulfill({ json: { slug: 'butter-croissant', available } }));
}

test('without a mock, the test can only say what the stock might be', async ({ page }) => {
  await page.goto('/bakes/butter-croissant');

  // The real answer is somewhere from 1 to 24. This is the most a test can claim about it.
  await expect(page.getByTestId('stock-status')).toHaveText(/^(In stock|Only [1-5] left)$/);
});

test('plenty on the shelf shows "In stock"', async ({ page }) => {
  await mockStock(page, 12);
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('In stock');
  await expect(page.getByRole('button', { name: 'Add to basket' })).toBeEnabled();
});

test('one on the shelf shows "Only 1 left"', async ({ page }) => {
  await mockStock(page, 1);
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('Only 1 left');
  await expect(page.getByRole('button', { name: 'Add to basket' })).toBeEnabled();
});

test('none on the shelf shows "Out of stock" and nothing can be added', async ({ page }) => {
  await mockStock(page, 0);
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('Out of stock');
  await expect(page.getByRole('button', { name: 'Add to basket' })).toBeDisabled();
});

test('a failed stock check says so, and the bake can still be bought', async ({ page }) => {
  await page.route(STOCK_CALL, (route) => route.fulfill({ status: 500, json: { error: { code: 'server-error', message: 'The stock room is on fire.' } } }));
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('We could not check the stock just now.');
  // The rest of the page came from the real site and is untouched.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Butter Croissant');
  await expect(page.getByRole('button', { name: 'Add to basket' })).toBeEnabled();
});

test('a request that never arrives is handled the same way', async ({ page }) => {
  // abort() fails the request the way a dropped connection would. No status code, no body.
  await page.route(STOCK_CALL, (route) => route.abort());
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('We could not check the stock just now.');
});

test('"Check again" recovers once the stock check works', async ({ page }) => {
  // { times: 1 } mocks the first request only. The one after it goes to the real site.
  await page.route(STOCK_CALL, (route) => route.fulfill({ status: 500, json: {} }), { times: 1 });
  await page.goto('/bakes/butter-croissant');
  await expect(page.getByTestId('stock-status')).toHaveText('We could not check the stock just now.');

  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByTestId('stock-status')).toHaveText(/^(In stock|Only [1-5] left)$/);
});

test('the real answer can be changed on its way to the page', async ({ page }) => {
  await page.route(STOCK_CALL, async (route) => {
    // fetch() sends the request to the real site. The test changes one field and passes the rest on.
    const response = await route.fetch();
    const stock = await response.json();
    await route.fulfill({ response, json: { ...stock, available: 0 } });
  });
  await page.goto('/bakes/butter-croissant');

  await expect(page.getByTestId('stock-status')).toHaveText('Out of stock');
});
