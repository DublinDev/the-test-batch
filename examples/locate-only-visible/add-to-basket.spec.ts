import { expect, test } from '@playwright/test';

/**
 * A bake page has two "Add to basket" buttons with the same test id: the main one, and one in a
 * sticky bar that only appears once you scroll past it. The bar is always in the DOM, just hidden.
 */

test('without locateOnlyVisible, the hidden button makes the click ambiguous', async ({ page }) => {
  await page.goto('/bakes/butter-croissant');

  // Fails with: strict mode violation: getByTestId('add-to-basket') resolved to 2 elements
  await expect(page.getByTestId('add-to-basket').click()).rejects.toThrow(/strict mode violation/);
});

test.describe('with locateOnlyVisible', () => {
  // New in Playwright 1.66. Off by default. Can also go in the `use` block of playwright.config.ts.
  test.use({ locateOnlyVisible: true });

  // The hidden button is skipped, so the click works.
  test('adds a croissant to the basket', async ({ page }) => {
    await page.goto('/bakes/butter-croissant');
    // Playwright reads this as getByTestId('add-to-basket').visible()
    await page.getByTestId('add-to-basket').click();
    await expect(page.getByText('added to your basket')).toBeVisible();
  });

  test('once the sticky bar shows, both buttons are visible', async ({ page }) => {
    await page.goto('/bakes/butter-croissant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Scroll down and the sticky bar appears. The main button is still visible too, even if scrolled off screen.
    await page.mouse.wheel(0, 2000);
    await expect(page.getByRole('region', { name: 'Quick add' })).toBeVisible();

    await expect(page.getByTestId('add-to-basket').click({ timeout: 2000 })).rejects.toThrow(/strict mode violation/);
  });
});
