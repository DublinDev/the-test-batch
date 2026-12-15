import { expect, test } from '@playwright/test';

/**
 * The site's menu is in the page twice: once for wide screens and once in the drawer for narrow ones.
 * Only one of them is ever on screen, but both are in the DOM, so a test id finds two basket links.
 */

test('a locator that matches two elements cannot be clicked', async ({ page }) => {
  await page.goto('/');

  const everyBasketLink = page.getByTestId('basket-link');
  await expect(everyBasketLink).toHaveCount(2);

  // Playwright will not guess which one you meant. It stops with a strict mode violation.
  await expect(everyBasketLink.click()).rejects.toThrow(/strict mode violation/);
});

test('filter({ visible: true }) keeps the one a visitor can see', async ({ page }) => {
  await page.goto('/');

  // The filter drops the hidden copy. On a wide screen that is the one in the drawer.
  const basketLink = page.getByTestId('basket-link').filter({ visible: true });
  await expect(basketLink).toHaveCount(1);

  await basketLink.click();
  await expect(page).toHaveURL('/basket');
});

test('role locators never saw the hidden copy', async ({ page }) => {
  await page.goto('/');

  // getByRole leaves out hidden elements by default, so there is nothing to filter.
  await expect(page.getByRole('link', { name: /^Basket/ })).toHaveCount(1);
});
