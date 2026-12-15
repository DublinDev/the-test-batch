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

  test('the test tools sit apart from the shop menu', async ({ page }) => {
    await page.goto('/');
    const tools = page.getByRole('navigation', { name: 'Test tools' });
    await expect(tools.getByRole('link')).toHaveText(['Control', 'Code on GitHub']);

    // The shop menu holds only the shop.
    const menu = page.getByRole('navigation', { name: 'Main' });
    await expect(menu.getByRole('link', { name: 'Control' })).toHaveCount(0);
    await expect(menu.getByRole('link', { name: 'Code on GitHub' })).toHaveCount(0);

    await tools.getByRole('link', { name: 'Control' }).click();
    await expect(page).toHaveURL('/control');
    await expect(tools.getByRole('link', { name: 'Control' })).toHaveAttribute('aria-current', 'page');
  });

  test('the test tools link to the public repository', async ({ page }) => {
    await page.goto('/');
    const repoLink = page.getByRole('navigation', { name: 'Test tools' }).getByRole('link', { name: 'Code on GitHub' });
    await expect(repoLink).toBeVisible();
    await expect(repoLink).toHaveAttribute('href', 'https://github.com/DublinDev/the-test-batch');
  });

  test('the footer links to the source code', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'Get the code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/DublinDev/the-test-batch',
    );
  });

  test('the about page explains the site and links to everything needed to use it', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'About this site' })).toBeVisible();

    // The demo accounts and test cards are listed, so nobody has to guess.
    await expect(page.getByRole('table', { name: 'Demo accounts' }).getByRole('row')).toHaveCount(4);
    await expect(page.getByRole('table', { name: 'Test cards' })).toContainText('4242 4242 4242 4242');

    // Every switch on the control page is described here too.
    const switches = page.getByRole('region', { name: 'Breaking it on purpose' });
    await expect(switches.getByRole('listitem')).toHaveCount(13);

    await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Running your own copy' }).click();
    await expect(page.getByRole('heading', { name: 'Running your own copy' })).toBeInViewport();
    await expect(page.getByRole('link', { name: 'View the code on GitHub' })).toHaveAttribute('href', 'https://github.com/DublinDev/the-test-batch');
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

    test('the test tools stay on screen without opening the menu', async ({ page }) => {
      await page.goto('/');
      const tools = page.getByRole('navigation', { name: 'Test tools' });
      await expect(tools.getByRole('link', { name: 'Control' })).toBeVisible();
      await expect(tools.getByRole('link', { name: 'Code on GitHub' })).toBeVisible();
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
