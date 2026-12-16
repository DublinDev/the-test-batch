import { expect, test } from './fixtures';

test.describe('navigation', () => {
  test('the home page shows three featured bakes', async ({ homePage }) => {
    await homePage.goto();
    await expect(homePage.heading).toHaveText('Baked this morning. Tested all day.');
    await expect(homePage.featuredCards).toHaveCount(3);
  });

  test('the basket link is in the DOM twice, but only one is visible', async ({ page, homePage, header }) => {
    await homePage.goto();

    // The desktop menu and the mobile drawer both contain the link.
    await expect(header.basketLinkCopies).toHaveCount(2);

    // The header's page object keeps the visible one, which is safe to act on.
    await expect(header.basketLink).toHaveCount(1);
    await header.openBasket();
    await expect(page).toHaveURL('/basket');

    // Role locators ignore hidden elements, so they never saw the duplicate in the first place.
    await expect(page.getByRole('link', { name: /^Basket/ })).toHaveCount(1);
  });

  test('the test tools sit apart from the shop menu', async ({ homePage, testTools, header }) => {
    await homePage.goto();
    await expect(testTools.switchesButton).toBeVisible();
    await expect(testTools.links).toHaveText(['Code on GitHub']);

    // The shop menu holds only the shop.
    await expect(header.link('Code on GitHub')).toHaveCount(0);
    await expect(header.mainNav.getByRole('button')).toHaveCount(0);
  });

  test('the control page is still there, one link away from the panel', async ({ page, homePage, switchPanel, controlPage }) => {
    await homePage.goto();
    await switchPanel.open();
    await switchPanel.panel.getByRole('link', { name: 'Open the full Control page' }).click();
    await expect(page).toHaveURL('/control');
    await expect(controlPage.summary).toHaveText('All switches are off.');
  });

  test('the test tools link to the public repository', async ({ homePage, testTools }) => {
    await homePage.goto();
    await expect(testTools.repoLink).toBeVisible();
    await expect(testTools.repoLink).toHaveAttribute('href', 'https://github.com/DublinDev/the-test-batch');
  });

  test('the footer links to the source code', async ({ homePage, footer }) => {
    await homePage.goto();
    await expect(footer.link('Get the code on GitHub')).toHaveAttribute('href', 'https://github.com/DublinDev/the-test-batch');
  });

  // The About page and the "not found" page are plain text and links, so their locators stay in the test.
  test('the about page explains the site and links to everything needed to use it', async ({ page, homePage, header }) => {
    await homePage.goto();
    await header.goTo('About');
    await expect(page.getByRole('heading', { level: 1, name: 'About this site' })).toBeVisible();

    // The demo accounts and test cards are listed, so nobody has to guess.
    await expect(page.getByRole('table', { name: 'Demo accounts' }).getByRole('row')).toHaveCount(4);
    await expect(page.getByRole('table', { name: 'Test cards' })).toContainText('4242 4242 4242 4242');

    // Every switch on the control page is described here too.
    const switches = page.getByRole('region', { name: 'Breaking it on purpose' });
    await expect(switches.getByRole('listitem')).toHaveCount(13);

    // What the site is built with, for anyone deciding whether to run their own copy.
    await expect(page.getByRole('table', { name: 'Tech stack' }).getByRole('rowheader')).toHaveText([
      'Pages',
      'API',
      'Data',
      'Payment form',
      'Hosting',
      'Tests',
      'Fonts',
    ]);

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

    test('the menu opens a drawer with the same links', async ({ page, homePage, header }) => {
      await homePage.goto();
      await expect(header.mainNav).toBeHidden();
      await expect(header.drawer).toBeHidden();

      await header.openMenu();
      await expect(header.drawer).toBeVisible();
      await header.goToFromDrawer('Bakes');

      await expect(page).toHaveURL('/bakes');
      await expect(header.drawer).toBeHidden();
    });

    test('the test tools stay on screen without opening the menu', async ({ homePage, testTools }) => {
      await homePage.goto();
      await expect(testTools.switchesButton).toBeVisible();
      await expect(testTools.repoLink).toBeVisible();
    });
  });
});

test.describe('cookie banner', () => {
  test.use({ acceptCookies: false });

  test('stays away once a choice is made', async ({ page, homePage, cookieBanner }) => {
    await homePage.goto();
    await expect(cookieBanner.banner).toBeVisible();

    await cookieBanner.chooseOnlyEssential();
    await expect(cookieBanner.banner).toBeHidden();

    await page.reload();
    await expect(homePage.heading).toBeVisible();
    await expect(cookieBanner.banner).toBeHidden();
  });
});
