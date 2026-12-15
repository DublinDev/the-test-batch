import { TEST_CARDS } from '../server/pay';
import { accounts, expect, test } from './fixtures';

const robin = { name: 'Robin Baker', email: 'robin@example.com', phone: '087 123 4567' };

test.describe('checkout', () => {
  test('an empty basket cannot be checked out', async ({ checkoutPage }) => {
    await checkoutPage.goto();
    await expect(checkoutPage.emptyBasketMessage).toBeVisible();
  });

  test.describe('with a cake in the basket', () => {
    test.beforeEach(async ({ checkoutPage, sandbox }) => {
      await sandbox.addToBasket(12, 1); // Chocolate Celebration Cake, €32.00
      await checkoutPage.goto();
      await expect(checkoutPage.stepHeading).toHaveText('Step 1 of 3: Your details');
    });

    test('a guest can order a cake and pay by card', async ({ page, checkoutPage, orderPage, header, api }) => {
      // Step 1: details.
      await checkoutPage.fillDetails({ ...robin, cakeMessage: 'Happy birthday Sam' });
      await expect(checkoutPage.cakeMessageCount).toHaveText('18 of 40 characters used');
      await checkoutPage.continue();

      // Step 2: collection.
      await expect(checkoutPage.stepHeading).toHaveText('Step 2 of 3: Collection');
      await expect(checkoutPage.stepHeading).toBeFocused();
      await checkoutPage.chooseCollection({ shop: 'Market Square, 3 Market Square', time: '10:00' });
      await checkoutPage.continue();

      // Step 3: the card form is in an iframe served from a different origin.
      await expect(checkoutPage.total).toHaveText('€32.00');
      await expect(checkoutPage.payment.payButton).toHaveText('Pay €32.00');
      await checkoutPage.payment.pay(TEST_CARDS.approved);

      await expect(checkoutPage.cardApproved).toContainText('Card ending 4242 approved.');
      await checkoutPage.placeOrder();

      // Confirmation.
      await expect(orderPage.heading).toHaveText('Thank you, Robin. Your order is confirmed.');
      await expect(orderPage.orderNumber).toHaveText('TB-1001');
      await expect(page).toHaveURL('/orders/TB-1001?placed=1');
      await expect(header.basketCount).toHaveText(/^0/);

      // The order really exists, with what was typed.
      const order = await (await api.get('/api/orders/TB-1001')).json();
      expect(order).toMatchObject({ name: 'Robin Baker', shop: 'market-square', time: '10:00', cakeMessage: 'Happy birthday Sam', totalCents: 3200 });
    });

    test('each step explains what is missing', async ({ checkoutPage }) => {
      await checkoutPage.fillDetails({ name: 'Robin Baker', email: 'robin-at-example' });
      await checkoutPage.continue();

      await expect(checkoutPage.problems).toBeFocused();
      await expect(checkoutPage.problemList).toHaveText([
        'Enter an email address in the format name@example.com.',
        'Enter a phone number we can reach you on.',
      ]);
      await expect(checkoutPage.email).toHaveAttribute('aria-invalid', 'true');
      await expect(checkoutPage.phone).toHaveAccessibleDescription('Enter a phone number we can reach you on.');
      await expect(checkoutPage.stepHeading).toHaveText('Step 1 of 3: Your details');
    });

    test('required fields carry an asterisk that is drawn by CSS', async ({ checkoutPage }) => {
      await expect(checkoutPage.requiredNote).toHaveText('Fields marked with * are required.');

      // The asterisk is a ::after pseudo-element, so no locator can find it. Its styles can still be read.
      const required = checkoutPage.fieldLabel('Full name');
      await expect(required).toHaveCSS('content', /^" \*"/, { pseudo: 'after' });
      await expect(required).toHaveCSS('color', 'rgb(179, 38, 74)', { pseudo: 'after' });
      await expect(checkoutPage.fieldLabel('Message on your cake (optional)')).toHaveCSS('content', 'none', { pseudo: 'after' });

      // It is decoration: the field's name is still exactly "Full name", and it says it is required on its own.
      await expect(checkoutPage.fullName).toHaveAccessibleName('Full name');
      await expect(checkoutPage.fullName).toHaveAttribute('aria-required', 'true');
      await expect(checkoutPage.cakeMessage).not.toHaveAttribute('aria-required');
    });

    test('a cake message over the limit is refused', async ({ checkoutPage }) => {
      await checkoutPage.fillDetails({ ...robin, cakeMessage: 'x'.repeat(41) });
      await checkoutPage.continue();
      await expect(checkoutPage.problems).toContainText('Your message must be 40 characters or fewer.');
    });

    test('going back keeps what was typed', async ({ checkoutPage }) => {
      await checkoutPage.fillDetails(robin);
      await checkoutPage.continue();
      await checkoutPage.back();
      await expect(checkoutPage.fullName).toHaveValue('Robin Baker');
    });

    test('a declined card can be replaced with a working one', async ({ checkoutPage }) => {
      await checkoutPage.fillDetails(robin);
      await checkoutPage.continue();
      await checkoutPage.chooseCollection({ time: '14:00' });
      await checkoutPage.continue();

      // Without a payment, the order cannot be placed.
      await checkoutPage.placeOrder();
      await expect(checkoutPage.problems).toContainText('Enter your card details to pay.');

      const payment = checkoutPage.payment;
      await payment.submit();
      await expect(payment.cardNumber).toHaveAccessibleDescription('Enter your card number.');

      await payment.pay(TEST_CARDS.declined);
      await expect(payment.error).toHaveText('Your card was declined. Try a different card.');

      // Only the number changes. The expiry date and security code are still in the form.
      await payment.fill({ number: TEST_CARDS.approved });
      await payment.submit();
      await expect(checkoutPage.cardApproved).toContainText('Card ending 4242 approved.');
    });
  });

  test('a signed-in customer has their details filled in', async ({ checkoutPage, sandbox }) => {
    await sandbox.loginAs('customer');
    await sandbox.addToBasket(1, 2);
    await checkoutPage.goto();
    await expect(checkoutPage.fullName).toHaveValue('Casey Customer');
    await expect(checkoutPage.email).toHaveValue(accounts.customer.email);
    // No cake in the basket, so no cake message.
    await expect(checkoutPage.cakeMessage).toHaveCount(0);
  });
});

test.describe('orders', () => {
  test('appear in the account, one row each', async ({ accountPage, orderPage, sandbox }) => {
    await sandbox.loginAs('customer');
    await sandbox.addToBasket(1, 2);
    await sandbox.placeOrder();
    await sandbox.addToBasket(6, 1);
    await sandbox.placeOrder({ time: '16:00' });

    await accountPage.goto();
    await expect(accountPage.orderRows).toHaveCount(2);

    const second = accountPage.orderRow('TB-1002');
    await expect(second).toContainText('€6.50');
    await expect(second).toContainText('16:00');
    await accountPage.viewOrder('TB-1002');

    await expect(orderPage.heading).toHaveText('Order TB-1002');
    await expect(orderPage.itemRow('Country Sourdough')).toBeVisible();
  });

  test('an admin moves an order to ready and the customer is told', async ({ adminPage, toasts, sandbox, api }) => {
    await sandbox.addToBasket(11, 1);
    const order = await sandbox.placeOrder({ email: 'robin@example.com', name: 'Robin Baker' });
    await sandbox.loginAs('admin');

    await adminPage.goto();
    await expect(adminPage.orderRow(order.number)).toContainText('Robin Baker');
    await adminPage.setOrderStatus(order.number, 'Ready to collect');
    await expect(toasts.message('is now ready to collect')).toBeVisible();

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
  test('is empty until the site has something to send', async ({ inboxPage }) => {
    await inboxPage.goto();
    await expect(inboxPage.emptyHeading).toBeVisible();
  });

  test('receives the order confirmation', async ({ inboxPage, sandbox }) => {
    await sandbox.addToBasket(4, 3);
    const order = await sandbox.placeOrder({ name: 'Robin Baker', email: 'robin@example.com' });

    await inboxPage.goto();
    await inboxPage.openMessage(`Your order ${order.number} is confirmed`);

    await expect(inboxPage.messageHeading).toHaveText(`Your order ${order.number} is confirmed`);
    await expect(inboxPage.message).toContainText('Hello Robin Baker,');
    await expect(inboxPage.message).toContainText('3 x Cinnamon Knot (Single): €10.20');
    await expect(inboxPage.message).toContainText('Total paid: €10.20');
  });
});

test.describe('API reference', () => {
  // The reference is one plain page of text, served by the API itself, so its locators stay here.
  test('lists the endpoints for people and for tools', async ({ page, request }) => {
    await page.goto('/api/docs');
    await expect(page.getByRole('heading', { level: 1, name: 'API reference' })).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: '/api/orders/{number}' })).toContainText('One order by its number');

    const spec = await (await request.get('/api/openapi.json')).json();
    expect(spec.openapi).toBe('3.1.0');
    expect(Object.keys(spec.paths)).toContain('/api/sandbox/switches');
  });
});
