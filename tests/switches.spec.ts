import { expect, test } from './fixtures';

/**
 * Each test here turns on one bug or chaos switch for its own sandbox and shows what it does.
 * In a video these are the "watch the test catch it" moments.
 */
test.describe('switches', () => {
  test('the control page turns a switch on and counts it', async ({ page }) => {
    await page.goto('/control');
    await expect(page.getByText('All switches are off.')).toBeVisible();

    await page.getByRole('switch', { name: 'Sort does not sort' }).check();
    await expect(page.getByText('1 switch is on.')).toBeVisible();

    await page.getByLabel('API delay').selectOption({ label: '0.5 seconds' });
    await expect(page.getByText('2 switches are on.')).toBeVisible();

    await page.getByRole('button', { name: 'Reset my sandbox' }).click();
    await expect(page.getByText('All switches are off.')).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Sort does not sort' })).not.toBeChecked();
  });

  test('api-delay keeps the skeletons on screen', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'api-delay': 2000 });
    await page.goto('/bakes');

    const results = page.getByRole('region', { name: 'Results' });
    await expect(page.getByTestId('bake-skeletons')).toBeVisible();
    await expect(results).toHaveAttribute('aria-busy', 'true');

    // Web-first assertions wait for the real content without any sleep.
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(results).toHaveAttribute('aria-busy', 'false');
  });

  test('api-failure-rate shows an error that can be retried', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'api-failure-rate': 100 });
    await page.goto('/bakes');
    await expect(page.getByRole('alert')).toContainText('We could not load the bakes.');

    await sandbox.setSwitches({ 'api-failure-rate': 0 });
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('article')).toHaveCount(6);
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

  test('basket-total-rounding makes three Cinnamon Knots a cent too cheap', async ({ page, sandbox }) => {
    await sandbox.addToBasket(4, 3);
    await page.goto('/basket');
    await expect(page.getByTestId('basket-total')).toHaveText('€10.20');

    await sandbox.setSwitches({ 'basket-total-rounding': true });
    await page.reload();
    await expect(page.getByTestId('line-total')).toHaveText('€10.20');
    await expect(page.getByTestId('basket-total')).toHaveText('€10.19');
  });

  test('sort-does-not-sort leaves the order alone', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'sort-does-not-sort': true });
    await page.goto('/bakes');
    await page.getByLabel('Sort by').selectOption({ label: 'Price: low to high' });
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(page.getByRole('article')).toHaveCount(6);

    // With the bug on, the cheapest bake is not first.
    await expect(page.getByRole('article').first().getByRole('heading')).not.toHaveText('Almond Shortbread');
  });

  test('search-drops-first-letter finds too much', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'search-drops-first-letter': true });
    await page.goto('/bakes');
    await page.getByRole('searchbox', { name: 'Search bakes' }).fill('rye');

    // "rye" should find one bake. Searching for "ye" also finds everything with "layers" in it.
    await expect(page.getByTestId('result-count')).toHaveText('3 bakes');
  });

  test('search-out-of-order shows results for an older search', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'search-out-of-order': true });
    await page.goto('/bakes');
    await expect(page.getByRole('article')).toHaveCount(6);

    // The slowest answer is the one for the first letter, so it arrives last and wins.
    const firstLetterAnswer = page.waitForResponse((response) => new URL(response.url()).searchParams.get('q') === 'c');
    await page.getByRole('searchbox', { name: 'Search bakes' }).pressSequentially('croissant', { delay: 80 });
    const stale = await (await firstLetterAnswer).json();

    expect(stale.total).toBeGreaterThan(3);
    await expect(page.getByRole('searchbox', { name: 'Search bakes' })).toHaveValue('croissant');
    await expect(page.getByTestId('result-count')).toHaveText(`${stale.total} bakes`);
  });

  test('double-submit-order turns two quick clicks into two orders', async ({ page, sandbox, api }) => {
    await sandbox.setSwitches({ 'double-submit-order': true });
    await sandbox.addToBasket(1, 1);
    await page.goto('/checkout');
    await page.getByLabel('Full name').fill('Robin Baker');
    await page.getByLabel('Email address').fill('robin@example.com');
    await page.getByLabel('Phone number').fill('087 123 4567');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Collection shop').selectOption({ index: 1 });
    await page.getByLabel('Collection day').selectOption({ index: 1 });
    await page.getByRole('radio', { name: '12:00' }).check();
    await page.getByRole('button', { name: 'Continue' }).click();
    const pay = page.frameLocator('iframe[title="Secure payment"]');
    await pay.getByLabel('Card number').fill('4242 4242 4242 4242');
    await pay.getByLabel('Expiry date').fill('12/39');
    await pay.getByLabel('Security code').fill('123');
    await pay.getByRole('button', { name: /^Pay/ }).click();
    await expect(page.getByText('Card ending 4242 approved.')).toBeVisible();

    // An impatient customer double-clicks. With the bug on, nothing stops the second click.
    await page.getByRole('button', { name: 'Place order' }).dblclick();
    await expect(page.getByRole('heading', { name: /Your order is confirmed/ })).toBeVisible();

    await expect.poll(async () => (await (await api.get('/api/orders')).json()).items.length).toBe(2);
  });

  test('random-ids removes test ids and changes element ids', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'random-ids': true });
    await page.goto('/bakes');
    await expect(page.getByRole('article')).toHaveCount(6);

    await expect(page.getByTestId('bake-card')).toHaveCount(0);
    await expect(page.locator('#search')).toHaveCount(0);
    await expect(page.getByRole('searchbox', { name: 'Search bakes' })).toHaveAttribute('id', /^search-[a-z0-9]+$/);
  });

  test('late-banner pushes the page down after it has loaded', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'late-banner': true });
    await page.goto('/bakes');
    const heading = page.getByRole('heading', { level: 1 });
    const before = (await heading.boundingBox())!.y;

    await expect(page.getByText('Free collection on every order this week.')).toBeVisible();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(before);
  });

  test('newsletter-popup covers the page until a handler closes it', async ({ page, sandbox }) => {
    await sandbox.setSwitches({ 'newsletter-popup': true });
    await page.goto('/bakes');
    const popup = page.getByRole('dialog', { name: 'Get 10% off your first batch' });

    const addToBasket = page.getByRole('article').first().getByRole('button', { name: 'Add to basket' });

    // It opens at a random moment in the first six seconds, and then nothing behind it can be clicked.
    await expect(popup).toBeVisible({ timeout: 10_000 });
    await expect(addToBasket.click({ timeout: 1000 })).rejects.toThrow(/intercepts pointer events/);

    // A locator handler closes the popup whenever it gets in the way, and the click carries on.
    await page.addLocatorHandler(popup, async () => {
      await popup.getByRole('button', { name: 'Close' }).click();
    });
    await addToBasket.click();

    await expect(popup).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: 'added to your basket' })).toBeVisible();
  });
});
