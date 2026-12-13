import { TEST_CARDS } from '../server/pay';
import { accounts, expect, test } from './fixtures';

test.describe('checkout', () => {
  test('an empty basket cannot be checked out', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page.getByText('Your basket is empty, so there is nothing to check out yet.')).toBeVisible();
  });

  test.describe('with a cake in the basket', () => {
    test.beforeEach(async ({ page, sandbox }) => {
      await sandbox.addToBasket(12, 1); // Chocolate Celebration Cake, €32.00
      await page.goto('/checkout');
      await expect(page.getByRole('heading', { name: 'Step 1 of 3: Your details' })).toBeVisible();
    });

    test('a guest can order a cake and pay by card', async ({ page, api }) => {
      // Step 1: details.
      await page.getByLabel('Full name').fill('Robin Baker');
      await page.getByLabel('Email address').fill('robin@example.com');
      await page.getByLabel('Phone number').fill('087 123 4567');
      await page.getByLabel('Message on your cake').fill('Happy birthday Sam');
      await expect(page.getByTestId('cake-message-count')).toHaveText('18 of 40 characters used');
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 2: collection. The days on offer depend on today's date, so pick by position.
      await expect(page.getByRole('heading', { name: 'Step 2 of 3: Collection' })).toBeFocused();
      await page.getByLabel('Collection shop').selectOption({ label: 'Market Square, 3 Market Square' });
      await page.getByLabel('Collection day').selectOption({ index: 1 });
      await page.getByRole('radio', { name: '10:00' }).check();
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 3: the card form is in an iframe served from a different origin.
      await expect(page.getByTestId('checkout-total')).toHaveText('€32.00');
      const pay = page.frameLocator('iframe[title="Secure payment"]');
      await pay.getByLabel('Card number').fill(TEST_CARDS.approved);
      await pay.getByLabel('Expiry date').fill('12/39');
      await pay.getByLabel('Security code').fill('123');
      await pay.getByRole('button', { name: 'Pay €32.00' }).click();

      await expect(page.getByText('Card ending 4242 approved.')).toBeVisible();
      await page.getByRole('button', { name: 'Place order' }).click();

      // Confirmation.
      await expect(page.getByRole('heading', { name: 'Thank you, Robin. Your order is confirmed.' })).toBeVisible();
      await expect(page.getByTestId('order-number')).toHaveText('TB-1001');
      await expect(page).toHaveURL('/orders/TB-1001?placed=1');
      await expect(page.getByTestId('basket-count').filter({ visible: true })).toHaveText(/^0/);

      // The order really exists, with what was typed.
      const order = await (await api.get('/api/orders/TB-1001')).json();
      expect(order).toMatchObject({ name: 'Robin Baker', shop: 'market-square', time: '10:00', cakeMessage: 'Happy birthday Sam', totalCents: 3200 });
    });

    test('each step explains what is missing', async ({ page }) => {
      await page.getByLabel('Full name').fill('Robin Baker');
      await page.getByLabel('Email address').fill('robin-at-example');
      await page.getByRole('button', { name: 'Continue' }).click();

      const problems = page.getByRole('alert');
      await expect(problems).toBeFocused();
      await expect(problems.getByRole('listitem')).toHaveText([
        'Enter an email address in the format name@example.com.',
        'Enter a phone number we can reach you on.',
      ]);
      await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByLabel('Phone number')).toHaveAccessibleDescription('Enter a phone number we can reach you on.');
      await expect(page.getByRole('heading', { name: 'Step 1 of 3: Your details' })).toBeVisible();
    });

    test('required fields carry an asterisk that is drawn by CSS', async ({ page }) => {
      await page.goto('/checkout');
      await expect(page.getByTestId('required-note')).toHaveText('Fields marked with * are required.');

      // The asterisk is a ::after pseudo-element, so no locator can find it. Its styles can still be read.
      const required = page.getByText('Full name', { exact: true });
      await expect(required).toHaveCSS('content', /^" \*"/, { pseudo: 'after' });
      await expect(required).toHaveCSS('color', 'rgb(179, 38, 74)', { pseudo: 'after' });
      await expect(page.getByText('Message on your cake (optional)')).toHaveCSS('content', 'none', { pseudo: 'after' });

      // It is decoration: the field's name is still exactly "Full name", and it says it is required on its own.
      const field = page.getByRole('textbox', { name: 'Full name', exact: true });
      await expect(field).toHaveAttribute('aria-required', 'true');
      await expect(page.getByRole('textbox', { name: /Message on your cake/ })).not.toHaveAttribute('aria-required');
    });

    test('a cake message over the limit is refused', async ({ page }) => {
      await page.getByLabel('Full name').fill('Robin Baker');
      await page.getByLabel('Email address').fill('robin@example.com');
      await page.getByLabel('Phone number').fill('087 123 4567');
      await page.getByLabel('Message on your cake').fill('x'.repeat(41));
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('alert')).toContainText('Your message must be 40 characters or fewer.');
    });

    test('going back keeps what was typed', async ({ page }) => {
      await page.getByLabel('Full name').fill('Robin Baker');
      await page.getByLabel('Email address').fill('robin@example.com');
      await page.getByLabel('Phone number').fill('087 123 4567');
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await expect(page.getByLabel('Full name')).toHaveValue('Robin Baker');
    });

    test('a declined card can be replaced with a working one', async ({ page }) => {
      await page.getByLabel('Full name').fill('Robin Baker');
      await page.getByLabel('Email address').fill('robin@example.com');
      await page.getByLabel('Phone number').fill('087 123 4567');
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Collection shop').selectOption({ index: 1 });
      await page.getByLabel('Collection day').selectOption({ index: 1 });
      await page.getByRole('radio', { name: '14:00' }).check();
      await page.getByRole('button', { name: 'Continue' }).click();

      // Without a payment, the order cannot be placed.
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByRole('alert')).toContainText('Enter your card details to pay.');

      const pay = page.frameLocator('iframe[title="Secure payment"]');
      await pay.getByRole('button', { name: /^Pay/ }).click();
      await expect(pay.getByLabel('Card number')).toHaveAccessibleDescription('Enter your card number.');

      await pay.getByLabel('Card number').fill(TEST_CARDS.declined);
      await pay.getByLabel('Expiry date').fill('12/39');
      await pay.getByLabel('Security code').fill('123');
      await pay.getByRole('button', { name: /^Pay/ }).click();
      await expect(pay.getByRole('alert')).toHaveText('Your card was declined. Try a different card.');

      await pay.getByLabel('Card number').fill(TEST_CARDS.approved);
      await pay.getByRole('button', { name: /^Pay/ }).click();
      await expect(page.getByText('Card ending 4242 approved.')).toBeVisible();
    });
  });

  test('a signed-in customer has their details filled in', async ({ page, sandbox }) => {
    await sandbox.loginAs('customer');
    await sandbox.addToBasket(1, 2);
    await page.goto('/checkout');
    await expect(page.getByLabel('Full name')).toHaveValue('Casey Customer');
    await expect(page.getByLabel('Email address')).toHaveValue(accounts.customer.email);
    // No cake in the basket, so no cake message.
    await expect(page.getByLabel('Message on your cake')).toHaveCount(0);
  });
});

test.describe('orders', () => {
  test('appear in the account, one row each', async ({ page, sandbox }) => {
    await sandbox.loginAs('customer');
    await sandbox.addToBasket(1, 2);
    await sandbox.placeOrder();
    await sandbox.addToBasket(6, 1);
    await sandbox.placeOrder({ time: '16:00' });

    await page.goto('/account');
    const orders = page.getByRole('table', { name: 'Your orders' });
    await expect(orders.getByRole('row')).toHaveCount(3);

    // Every row has a "View" link. Find the row by its order number first.
    const second = orders.getByRole('row', { name: /TB-1002/ });
    await expect(second).toContainText('€6.50');
    await expect(second).toContainText('16:00');
    await second.getByRole('link', { name: 'View' }).click();

    await expect(page.getByRole('heading', { name: 'Order TB-1002' })).toBeVisible();
    await expect(page.getByRole('row', { name: /Country Sourdough/ })).toBeVisible();
  });

  test('an admin moves an order to ready and the customer is told', async ({ page, sandbox, api }) => {
    await sandbox.addToBasket(11, 1);
    const order = await sandbox.placeOrder({ email: 'robin@example.com', name: 'Robin Baker' });
    await sandbox.loginAs('admin');

    await page.goto('/admin');
    const row = page.getByRole('table', { name: 'Orders' }).getByRole('row', { name: new RegExp(order.number) });
    await expect(row).toContainText('Robin Baker');
    await row.getByLabel('Status').selectOption({ label: 'Ready to collect' });
    await expect(page.getByRole('status').filter({ hasText: 'is now ready to collect' })).toBeVisible();

    const inbox = await (await api.get('/api/inbox', { params: { to: 'robin@example.com' } })).json();
    expect(inbox.items.map((email: { subject: string }) => email.subject)).toEqual([
      `Your order ${order.number} is ready to collect`,
      `Your order ${order.number} is confirmed`,
    ]);
  });

  test("one customer cannot open another customer's order", async ({ sandbox, api }) => {
    await sandbox.addToBasket(1, 1);
    const order = await sandbox.placeOrder(); // placed as a guest
    await sandbox.loginAs('customer');
    expect((await api.get(`/api/orders/${order.number}`)).status()).toBe(404);
  });

  test('the same payment cannot pay for two orders', async ({ sandbox, api }) => {
    const options = await (await api.get('/api/collection')).json();
    const data = {
      name: 'Casey Customer',
      email: 'casey@example.com',
      phone: '087 123 4567',
      shop: options.shops[0].id,
      date: options.days[0].date,
      time: options.times[0],
      paymentToken: `tok_${'a'.repeat(20)}`,
      cardLast4: '4242',
    };

    await sandbox.addToBasket(1, 1);
    const first = await api.post('/api/orders', { data });
    expect(first.status()).toBe(201);

    // Something new goes in the basket, and the same payment is sent again.
    await sandbox.addToBasket(4, 1);
    const replay = await api.post('/api/orders', { data });

    // The server answers with the order that payment already bought, and creates nothing.
    expect(replay.status()).toBe(200);
    expect((await replay.json()).number).toBe((await first.json()).number);
    expect((await (await api.get('/api/orders')).json()).items).toHaveLength(1);
  });
});

test.describe('inbox', () => {
  test('is empty until the site has something to send', async ({ page }) => {
    await page.goto('/inbox');
    await expect(page.getByRole('heading', { name: 'No messages yet' })).toBeVisible();
  });

  test('receives the order confirmation', async ({ page, sandbox }) => {
    await sandbox.addToBasket(4, 3);
    const order = await sandbox.placeOrder({ name: 'Robin Baker', email: 'robin@example.com' });

    await page.goto('/inbox');
    await page.getByRole('link', { name: `Your order ${order.number} is confirmed` }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Your order ${order.number} is confirmed`);
    const message = page.getByRole('article');
    await expect(message).toContainText('Hello Robin Baker,');
    await expect(message).toContainText('3 x Cinnamon Knot (Single): €10.20');
    await expect(message).toContainText('Total paid: €10.20');
  });
});

test.describe('API reference', () => {
  test('lists the endpoints for people and for tools', async ({ page, request }) => {
    await page.goto('/api/docs');
    await expect(page.getByRole('heading', { level: 1, name: 'API reference' })).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: '/api/orders/{number}' })).toContainText('One order by its number');

    const spec = await (await request.get('/api/openapi.json')).json();
    expect(spec.openapi).toBe('3.1.0');
    expect(Object.keys(spec.paths)).toContain('/api/sandbox/switches');
  });
});
