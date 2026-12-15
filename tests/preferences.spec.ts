import { expect, test } from './fixtures';

/**
 * Some people ask their system for less motion, more contrast or their own colours.
 * Playwright can ask on their behalf, so each of these runs as that kind of visitor would see the site.
 */
test.describe('display preferences', () => {
  test.describe('by default', () => {
    test('toasts slide in and edges are soft', async ({ page }) => {
      await page.goto('/bakes/butter-croissant');
      await page.getByRole('button', { name: 'Add to basket' }).click();
      const toast = page.getByRole('status').getByText(/added to your basket/);
      await expect(toast.locator('..')).toHaveCSS('animation-duration', '0.2s');

      await page.goto('/bakes');
      // A bake has no box round it, only a softly rounded picture.
      await expect(page.getByTestId('bake-card').first()).toHaveCSS('border-top-style', 'none');
      await expect(page.getByTestId('bake-card').first().locator('img')).toHaveCSS('border-top-left-radius', '20px');
      await expect(page.getByRole('searchbox', { name: 'Search bakes' })).toHaveCSS('border-top-color', 'rgb(185, 169, 152)');
    });
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('nothing slides or fades', async ({ page }) => {
      await page.goto('/bakes/butter-croissant');
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);

      await page.getByRole('button', { name: 'Add to basket' }).click();
      const toast = page.getByRole('status').getByText(/added to your basket/);
      await expect(toast.locator('..')).toHaveCSS('animation-duration', /^(1e-05|0\.00001)s$/);
      await expect(page.getByRole('button', { name: 'Add to basket' })).toHaveCSS('transition-duration', /^(1e-05|0\.00001)s/);
    });
  });

  test.describe('with more contrast', () => {
    test.use({ contrast: 'more' });

    test('borders are darker and heavier', async ({ page }) => {
      await page.goto('/bakes');
      expect(await page.evaluate(() => matchMedia('(prefers-contrast: more)').matches)).toBe(true);

      await expect(page.getByTestId('bake-card').first()).toHaveCSS('border-top-color', 'rgb(107, 90, 76)');
      await expect(page.getByTestId('bake-card').first()).toHaveCSS('box-shadow', 'none');
      const search = page.getByRole('searchbox', { name: 'Search bakes' });
      await expect(search).toHaveCSS('border-top-color', 'rgb(43, 29, 22)');
      await expect(search).toHaveCSS('border-top-width', '2px');
    });
  });

  test.describe('with forced colours', () => {
    test.use({ forcedColors: 'active' });

    test('state that was shown by a background is shown another way', async ({ page, sandbox }) => {
      await page.goto('/bakes');
      expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

      // The current page in the menu was a dark pill. Backgrounds are gone, so it is underlined instead.
      const menu = page.getByRole('navigation', { name: 'Main' });
      await expect(menu.getByRole('link', { name: 'Bakes' })).toHaveCSS('text-decoration-line', 'underline');
      await expect(menu.getByRole('link', { name: 'About' })).toHaveCSS('text-decoration-line', 'none');

      // Tags were coloured pills, so they gain an outline.
      await expect(page.getByRole('list', { name: 'Dietary information' }).first().getByRole('listitem').first()).toHaveCSS('border-top-style', 'solid');

      // The checkout steps were coloured pills too.
      await sandbox.addToBasket(1, 1);
      await page.goto('/checkout');
      const steps = page.getByRole('list', { name: 'Checkout steps' }).getByRole('listitem');
      await expect(steps).toHaveCount(3);
      await expect(steps.first()).toHaveCSS('border-top-width', '1px');
      await expect(steps.first()).toHaveCSS('forced-color-adjust', 'none');
      await expect(steps.nth(1)).toHaveCSS('forced-color-adjust', 'auto');
    });

    test('the switches on the control page still show which way they are set', async ({ page }) => {
      await page.goto('/control');
      const toggle = page.getByRole('switch', { name: 'Late banner' });
      await expect(toggle).toHaveCSS('border-top-width', '2px');

      const knobBefore = await toggle.evaluate((el) => getComputedStyle(el, '::after').transform);
      await toggle.check();
      await expect(toggle).toBeChecked();
      await expect.poll(() => toggle.evaluate((el) => getComputedStyle(el, '::after').transform)).not.toBe(knobBefore);
    });
  });
});
