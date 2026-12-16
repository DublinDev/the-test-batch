import { expect, test } from './fixtures';

/**
 * The "Live switches" panel: the control page's switches, docked beside whatever page is open.
 * Flip one and the page changes there and then, with no reload.
 */
test.describe('live switches panel', () => {
  test('is not in the page until it is opened', async ({ homePage, switchPanel }) => {
    await homePage.goto();
    await expect(switchPanel.openButton).toHaveAttribute('aria-expanded', 'false');
    await expect(switchPanel.panel).toHaveCount(0);

    await switchPanel.open();
    await expect(switchPanel.panel).toBeVisible();
    await expect(switchPanel.openButton).toHaveAttribute('aria-expanded', 'true');
    await expect(switchPanel.summary).toHaveText('All switches are off.');
  });

  test('a server-side switch changes the page without a reload', async ({ bakesPage, switchPanel }) => {
    await bakesPage.goto();
    await bakesPage.sortBy('Price: low to high');
    await expect(bakesPage.cardHeadings.first()).toHaveText('Almond Shortbread');

    await switchPanel.open();
    await switchPanel.turnOn('Sort does not sort');
    await expect(bakesPage.cardHeadings.first()).not.toHaveText('Almond Shortbread');
    await expect(switchPanel.summary).toHaveText('1 switch is on.');

    await switchPanel.turnOff('Sort does not sort');
    await expect(bakesPage.cardHeadings.first()).toHaveText('Almond Shortbread');
  });

  test('a layout switch appears on the page it was turned on from', async ({ bakesPage, header, switchPanel }) => {
    await bakesPage.goto();
    await expect(bakesPage.cards).toHaveCount(6);
    await switchPanel.open();
    await switchPanel.turnOn('Late banner');
    await expect(header.lateBanner).toBeVisible();

    await switchPanel.turnOff('Late banner');
    await expect(header.lateBanner).toBeHidden();
  });

  test('the basket total goes a cent short while you watch', async ({ basketPage, switchPanel, sandbox }) => {
    await sandbox.addToBasket(4, 3);
    await basketPage.goto();
    await expect(basketPage.total).toHaveText('€10.20');

    await switchPanel.open();
    await switchPanel.turnOn('Basket total rounding');
    await expect(basketPage.total).toHaveText('€10.19');
  });

  test('stays open, with its switches, from page to page and through a reload', async ({ page, homePage, header, switchPanel }) => {
    await homePage.goto();
    await switchPanel.open();
    await switchPanel.choose('API delay', '0.5 seconds');
    await expect(switchPanel.openButton).toHaveText(/1 on/);

    await header.goTo('Bakes');
    await expect(page).toHaveURL('/bakes');
    await expect(switchPanel.panel).toBeVisible();
    await expect(switchPanel.choice('API delay')).toHaveValue('500');

    await page.reload();
    await expect(switchPanel.panel).toBeVisible();
    await expect(switchPanel.summary).toHaveText('1 switch is on.');

    await switchPanel.resetButton.click();
    await expect(switchPanel.summary).toHaveText('All switches are off.');
  });

  test('closes with Escape and hands focus back to its button', async ({ page, homePage, switchPanel }) => {
    await homePage.goto();
    await switchPanel.open();
    await expect(switchPanel.panel).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(switchPanel.panel).toHaveCount(0);
    await expect(switchPanel.openButton).toBeFocused();
  });

  test('docks beside the page on a wide screen instead of covering it', async ({ page, homePage, switchPanel }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await homePage.goto();
    await switchPanel.open();
    await expect(switchPanel.panel).toBeVisible();

    const panel = (await switchPanel.panel.boundingBox())!;
    const main = (await page.getByRole('main').boundingBox())!;
    expect(main.x + main.width).toBeLessThanOrEqual(panel.x);
  });

  test('a switch set through the API shows in the panel, so tests never need to click it', async ({ homePage, switchPanel, sandbox }) => {
    await sandbox.setSwitches({ 'shifted-button': true });
    await homePage.goto();
    await switchPanel.open();
    await expect(switchPanel.toggle('Shifted button')).toBeChecked();
  });
});
