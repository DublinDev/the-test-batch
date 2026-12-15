import { expect, test } from './fixtures';

/**
 * When a web font arrives after the text is already on screen, the text changes width and the page moves.
 * A click that lands at that moment can miss. So the site waits for its fonts, but not for ever.
 */
test.describe('page loading', () => {
  test('the page appears only once its fonts are ready', async ({ page }) => {
    await page.route('**/*.woff2', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    // Note the state of the fonts at the moment the first heading is added to the page.
    await page.addInitScript(() => {
      new MutationObserver((_changes, observer) => {
        if (!document.querySelector('h1')) return;
        observer.disconnect();
        const ready = ['Inter Variable', 'Fraunces Variable'].every((name) => document.fonts.check(`1em "${name}"`));
        Object.assign(window, { fontsReadyAtFirstHeading: ready });
      }).observe(document, { childList: true, subtree: true });
    });

    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { fontsReadyAtFirstHeading: boolean }).fontsReadyAtFirstHeading)).toBe(true);
  });

  test('the page still appears when its fonts cannot be loaded', async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort());
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1, name: 'About this site' })).toBeVisible();
  });

  test('the page still appears when its fonts never answer', async ({ page }) => {
    await page.route('**/*.woff2', () => {
      // Deliberately left hanging.
    });
    await page.goto('/about', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1, name: 'About this site' })).toBeVisible();
  });
});
