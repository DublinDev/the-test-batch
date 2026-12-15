import { TEST_CARDS } from '../server/pay';
import { expect, test } from './fixtures';

/**
 * Each test here turns on one bug or chaos switch for its own sandbox and shows what it does.
 * In a video these are the "watch the test catch it" moments.
 */
test.describe('switches', () => {
  test('the control page turns a switch on and counts it', async ({ controlPage }) => {
    await controlPage.goto();
    await expect(controlPage.summary).toHaveText('All switches are off.');

    await controlPage.turnOn('Sort does not sort');
    await expect(controlPage.summary).toHaveText('1 switch is on.');

    await controlPage.choose('API delay', '0.5 seconds');
    await expect(controlPage.summary).toHaveText('2 switches are on.');

    await controlPage.reset();
    await expect(controlPage.summary).toHaveText('All switches are off.');
    await expect(controlPage.toggle('Sort does not sort')).not.toBeChecked();
  });

  test('api-delay keeps the skeletons on screen', async ({ bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'api-delay': 2000 });
    await bakesPage.goto();

    await expect(bakesPage.skeletons).toBeVisible();
    await expect(bakesPage.results).toHaveAttribute('aria-busy', 'true');

    // Web-first assertions wait for the real content without any sleep.
    await expect(bakesPage.cards).toHaveCount(6);
    await expect(bakesPage.results).toHaveAttribute('aria-busy', 'false');
  });

  test('api-failure-rate shows an error that can be retried', async ({ bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'api-failure-rate': 100 });
    await bakesPage.goto();
    await expect(bakesPage.error).toContainText('We could not load the bakes.');

    await sandbox.setSwitches({ 'api-failure-rate': 0 });
    await bakesPage.tryAgain();
    await expect(bakesPage.cards).toHaveCount(6);
  });

  test('api-failure-rate fails the same calls in every fresh sandbox', async ({ playwright, baseURL }) => {
    const pattern = async () => {
      const client = await playwright.request.newContext({ baseURL });
      await client.post('/api/sandbox');
      await client.put('/api/sandbox/switches', { data: { 'api-failure-rate': 50 } });
      const statuses: number[] = [];
      for (let call = 0; call < 8; call++) statuses.push((await client.get('/api/bakes')).status());
      await client.delete('/api/sandbox');
      await client.dispose();
      return statuses;
    };
    const first = await pattern();
    expect(first).toContain(200);
    expect(first).toContain(500);
    expect(await pattern()).toEqual(first);
  });

  test('api-fails-first-attempts fails until the sandbox reaches that attempt', async ({ playwright, baseURL }) => {
    // The fixture passes testInfo.retry when it creates a sandbox. Here two sandboxes stand in for a first run and its retry.
    const statusOnAttempt = async (attempt: number) => {
      const client = await playwright.request.newContext({ baseURL });
      const created = await client.post('/api/sandbox', { data: { attempt } });
      expect((await created.json()).attempt).toBe(attempt);
      await client.put('/api/sandbox/switches', { data: { 'api-fails-first-attempts': 1 } });
      const status = (await client.get('/api/bakes')).status();
      await client.delete('/api/sandbox');
      await client.dispose();
      return status;
    };
    expect(await statusOnAttempt(0)).toBe(500);
    expect(await statusOnAttempt(1)).toBe(200);
  });

  test('api-fails-first-attempts breaks the page on a first attempt', async ({ bakesPage, sandbox }, testInfo) => {
    // This suite runs without the switch, so the only attempt that sees the failure is the first one.
    test.skip(testInfo.retry > 0, 'On a retry the sandbox has moved past the failing attempt, which is the point of the switch.');
    await sandbox.setSwitches({ 'api-fails-first-attempts': 1 });
    await bakesPage.goto();
    await expect(bakesPage.error).toContainText('We could not load the bakes.');
  });

  test('a sandbox refuses an attempt number that makes no sense', async ({ request }) => {
    const response = await request.post('/api/sandbox', { data: { attempt: -1 } });
    expect(response.status()).toBe(400);
    expect((await response.json()).error.code).toBe('validation');
  });

  test('basket-total-rounding makes three Cinnamon Knots a cent too cheap', async ({ page, basketPage, sandbox }) => {
    await sandbox.addToBasket(4, 3);
    await basketPage.goto();
    await expect(basketPage.total).toHaveText('€10.20');

    await sandbox.setSwitches({ 'basket-total-rounding': true });
    await page.reload();
    await expect(basketPage.row('Cinnamon Knot').lineTotal).toHaveText('€10.20');
    await expect(basketPage.total).toHaveText('€10.19');
  });

  test('sort-does-not-sort leaves the order alone', async ({ page, bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'sort-does-not-sort': true });
    await bakesPage.goto();
    await bakesPage.sortBy('Price: low to high');
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(bakesPage.cards).toHaveCount(6);

    // With the bug on, the cheapest bake is not first.
    await expect(bakesPage.cardHeadings.first()).not.toHaveText('Almond Shortbread');
  });

  test('search-drops-first-letter finds too much', async ({ bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'search-drops-first-letter': true });
    await bakesPage.goto();
    await bakesPage.search('rye');

    // "rye" should find one bake. Searching for "ye" also finds everything with "layers" in it.
    await expect(bakesPage.resultCount).toHaveText('3 bakes');
  });

  test('search-out-of-order shows results for an older search', async ({ page, bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'search-out-of-order': true });
    await bakesPage.goto();
    await expect(bakesPage.cards).toHaveCount(6);

    // The slowest answer is the one for the first letter, so it arrives last and wins.
    const firstLetterAnswer = page.waitForResponse((response) => new URL(response.url()).searchParams.get('q') === 'c');
    await bakesPage.typeIntoSearch('croissant');
    const stale = await (await firstLetterAnswer).json();

    expect(stale.total).toBeGreaterThan(3);
    await expect(bakesPage.searchBox).toHaveValue('croissant');
    await expect(bakesPage.resultCount).toHaveText(`${stale.total} bakes`);
  });

  test('double-submit-order turns two quick clicks into two orders', async ({ checkoutPage, orderPage, sandbox, api }) => {
    await sandbox.setSwitches({ 'double-submit-order': true });
    await sandbox.addToBasket(1, 1);
    await checkoutPage.goto();
    await checkoutPage.fillDetails({ name: 'Robin Baker', email: 'robin@example.com', phone: '087 123 4567' });
    await checkoutPage.continue();
    await checkoutPage.chooseCollection({ time: '12:00' });
    await checkoutPage.continue();
    await checkoutPage.payment.pay(TEST_CARDS.approved);
    await expect(checkoutPage.cardApproved).toContainText('Card ending 4242 approved.');

    // An impatient customer double-clicks. With the bug on, nothing stops the second click.
    await checkoutPage.placeOrderWithDoubleClick();
    await expect(orderPage.heading).toHaveText(/Your order is confirmed/);

    await expect.poll(async () => (await (await api.get('/api/orders')).json()).items.length).toBe(2);
  });

  test('random-ids removes test ids and changes element ids', async ({ page, bakesPage, sandbox }) => {
    await sandbox.setSwitches({ 'random-ids': true });
    await bakesPage.goto();
    await expect(bakesPage.cards).toHaveCount(6);

    // This test is about the markup itself, so the locators that stop working are written out here.
    await expect(page.getByTestId('bake-card')).toHaveCount(0);
    await expect(page.locator('#search')).toHaveCount(0);
    await expect(bakesPage.searchBox).toHaveAttribute('id', /^search-[a-z0-9]+$/);
  });

  test('late-banner pushes the page down after it has loaded', async ({ bakesPage, header, sandbox }) => {
    await sandbox.setSwitches({ 'late-banner': true });
    await bakesPage.goto();
    const before = (await bakesPage.heading.boundingBox())!.y;

    await expect(header.lateBanner).toBeVisible();
    expect((await bakesPage.heading.boundingBox())!.y).toBeGreaterThan(before);
  });

  test('newsletter-popup covers the page until a handler closes it', async ({ page, bakesPage, newsletterPopup, toasts, sandbox }) => {
    await sandbox.setSwitches({ 'newsletter-popup': true });
    await bakesPage.goto();
    const card = bakesPage.firstCard;

    // It opens at a random moment in the first six seconds, and then nothing behind it can be clicked.
    await expect(newsletterPopup.dialog).toBeVisible({ timeout: 10_000 });
    await expect(card.addToBasketButton.click({ timeout: 1000 })).rejects.toThrow(/intercepts pointer events/);

    // A locator handler closes the popup whenever it gets in the way, and the click carries on.
    await page.addLocatorHandler(newsletterPopup.dialog, async () => {
      await newsletterPopup.close();
    });
    await card.addToBasket();

    await expect(newsletterPopup.dialog).toBeHidden();
    await expect(toasts.message('added to your basket')).toBeVisible();
  });

  test('shifted-button nudges "Add to basket" and moves nothing else', async ({ page, bakeDetailPage, sandbox }) => {
    await bakeDetailPage.goto('butter-croissant');
    const button = bakeDetailPage.addToBasketButton;
    const price = bakeDetailPage.price;
    await expect(button).toBeVisible();
    const buttonBefore = (await button.boundingBox())!;
    const priceBefore = (await price.boundingBox())!;

    await sandbox.setSwitches({ 'shifted-button': true });
    await page.reload();
    await expect(button).toBeVisible();
    const buttonAfter = (await button.boundingBox())!;

    // Too small to notice by eye, which is what makes it a job for a screenshot comparison.
    expect(buttonAfter.x - buttonBefore.x).toBe(2);
    expect(buttonAfter.y - buttonBefore.y).toBe(3);
    expect(buttonAfter.width).toBe(buttonBefore.width);
    expect(await price.boundingBox()).toEqual(priceBefore);
  });

  test('missing-labels leaves the page looking the same but takes the names away', async ({ page, loginPage, sandbox }) => {
    await loginPage.goto();
    await expect(loginPage.email).toBeVisible();
    await expect(loginPage.password).toBeVisible();

    await sandbox.setSwitches({ 'missing-labels': true });
    await page.reload();

    // The words are still on the page, and so are the fields. They have simply stopped belonging to each other.
    await expect(loginPage.form.getByText('Email address', { exact: true })).toBeVisible();
    await expect(loginPage.form.getByText('Password', { exact: true })).toBeVisible();
    await expect(loginPage.form.locator('input')).toHaveCount(2);
    await expect(loginPage.email).toHaveCount(0);
    await expect(loginPage.password).toHaveCount(0);
  });

  test('missing-labels also strips the names from icon-only buttons', async ({ page, bakeDetailPage, sandbox }) => {
    await sandbox.setSwitches({ 'missing-labels': true });
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.heading).toHaveText('Butter Croissant');

    await expect(bakeDetailPage.increaseQuantityButton).toHaveCount(0);
    // The button is still there and still works. Only its text, a plus sign, is left to name it.
    // The page object finds it and the field by their names, which are gone, so they are found another way here.
    await page.getByRole('button', { name: '+', exact: true }).click();
    await expect(page.getByRole('textbox')).toHaveValue('2');
  });
});
