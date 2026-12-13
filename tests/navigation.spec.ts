import { expect, test } from './fixtures';

test.describe('navigation', () => {
  test('the home page shows three featured bakes', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Baked this morning. Tested all day.');
    const featured = page.getByRole('region', { name: 'Featured bakes' });
    await expect(featured.getByRole('article')).toHaveCount(3);
  });

  test('the basket link is in the DOM twice, but only one is visible', async ({ page }) => {
    await page.goto('/');

    // The desktop menu and the mobile drawer both contain the link.
    const everyBasketLink = page.getByTestId('basket-link');
    await expect(everyBasketLink).toHaveCount(2);

    // Asking for the visible one gives a locator that is safe to act on.
    const basketLink = everyBasketLink.filter({ visible: true });
    await expect(basketLink).toHaveCount(1);
    await basketLink.click();
    await expect(page).toHaveURL('/basket');

    // Role locators ignore hidden elements, so they never saw the duplicate in the first place.
    await expect(page.getByRole('link', { name: /^Basket/ })).toHaveCount(1);
  });

  test('the footer links to the source code', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'Get the code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/DublinDev/the-test-batch',
    );
  });

  test('unknown pages show a helpful message', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { name: 'That page is not on the menu' })).toBeVisible();
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test('the menu opens a drawer with the same links', async ({ page }) => {
      await page.goto('/');
      const drawer = page.getByRole('navigation', { name: 'Mobile' });
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
      await expect(drawer).toBeHidden();

      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(drawer).toBeVisible();
      await drawer.getByRole('link', { name: 'Bakes' }).click();

      await expect(page).toHaveURL('/bakes');
      await expect(drawer).toBeHidden();
    });
  });
});

test.describe('cookie banner', () => {
  test.use({ acceptCookies: false });

  test('stays away once a choice is made', async ({ page }) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Cookies' });
    await expect(banner).toBeVisible();

    await banner.getByRole('button', { name: 'Only essential' }).click();
    await expect(banner).toBeHidden();

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(banner).toBeHidden();
  });
});
