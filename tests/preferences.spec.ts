import { expect, test } from './fixtures';

/**
 * Some people ask their system for less motion, more contrast or their own colours.
 * Playwright can ask on their behalf, so each of these runs as that kind of visitor would see the site.
 */
test.describe('display preferences', () => {
  test.describe('by default', () => {
    test('toasts slide in and edges are soft', async ({ bakeDetailPage, bakesPage, toasts }) => {
      await bakeDetailPage.goto('butter-croissant');
      await bakeDetailPage.addToBasket();
      await expect(toasts.box(/added to your basket/)).toHaveCSS('animation-duration', '0.2s');

      await bakesPage.goto();
      // A bake has no box round it, only a softly rounded picture.
      await expect(bakesPage.cards.first()).toHaveCSS('border-top-style', 'none');
      await expect(bakesPage.cards.first().locator('img')).toHaveCSS('border-top-left-radius', '20px');
      await expect(bakesPage.searchBox).toHaveCSS('border-top-color', 'rgb(185, 169, 152)');
    });
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('nothing slides or fades', async ({ page, bakeDetailPage, toasts }) => {
      await bakeDetailPage.goto('butter-croissant');
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);

      await bakeDetailPage.addToBasket();
      await expect(toasts.box(/added to your basket/)).toHaveCSS('animation-duration', /^(1e-05|0\.00001)s$/);
      await expect(bakeDetailPage.addToBasketButton).toHaveCSS('transition-duration', /^(1e-05|0\.00001)s/);
    });
  });

  test.describe('with more contrast', () => {
    test.use({ contrast: 'more' });

    test('borders are darker and heavier', async ({ page, bakesPage }) => {
      await bakesPage.goto();
      expect(await page.evaluate(() => matchMedia('(prefers-contrast: more)').matches)).toBe(true);

      await expect(bakesPage.cards.first()).toHaveCSS('border-top-color', 'rgb(107, 90, 76)');
      await expect(bakesPage.cards.first()).toHaveCSS('box-shadow', 'none');
      await expect(bakesPage.searchBox).toHaveCSS('border-top-color', 'rgb(43, 29, 22)');
      await expect(bakesPage.searchBox).toHaveCSS('border-top-width', '2px');
    });
  });

  test.describe('with forced colours', () => {
    test.use({ forcedColors: 'active' });

    test('state that was shown by a background is shown another way', async ({ page, bakesPage, checkoutPage, header, sandbox }) => {
      await bakesPage.goto();
      expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

      // The current page in the menu was a dark pill. Backgrounds are gone, so it is underlined instead.
      await expect(header.link('Bakes')).toHaveCSS('text-decoration-line', 'underline');
      await expect(header.link('About')).toHaveCSS('text-decoration-line', 'none');

      // Tags were coloured pills, so they gain an outline.
      await expect(bakesPage.dietaryTags.first()).toHaveCSS('border-top-style', 'solid');

      // The checkout steps were coloured pills too.
      await sandbox.addToBasket(1, 1);
      await checkoutPage.goto();
      await expect(checkoutPage.steps).toHaveCount(3);
      await expect(checkoutPage.steps.first()).toHaveCSS('border-top-width', '1px');
      await expect(checkoutPage.steps.first()).toHaveCSS('forced-color-adjust', 'none');
      await expect(checkoutPage.steps.nth(1)).toHaveCSS('forced-color-adjust', 'auto');
    });

    test('the switches on the control page still show which way they are set', async ({ controlPage }) => {
      await controlPage.goto();
      const toggle = controlPage.toggle('Late banner');
      await expect(toggle).toHaveCSS('border-top-width', '2px');

      const knobBefore = await toggle.evaluate((el) => getComputedStyle(el, '::after').transform);
      await controlPage.turnOn('Late banner');
      await expect(toggle).toBeChecked();
      await expect.poll(() => toggle.evaluate((el) => getComputedStyle(el, '::after').transform)).not.toBe(knobBefore);
    });
  });
});
