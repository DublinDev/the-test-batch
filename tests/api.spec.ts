import { accounts, expect, test } from './fixtures';

/**
 * These tests never open a page. The built-in `request` fixture has no cookies of its own,
 * so each test names its sandbox with the X-Sandbox-Id header.
 */
test.describe('API', () => {
  test('lists bakes with paging information', async ({ request }) => {
    const response = await request.get('/api/bakes', { params: { category: 'bread', sort: 'price-asc' } });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ total: 5, page: 1, pageSize: 6, pageCount: 1 });
    expect(body.items[0]).toMatchObject({ slug: 'olive-focaccia', priceCents: 550 });
  });

  test('returns one bake with its reviews, or a 404', async ({ request }) => {
    const found = await request.get('/api/bakes/seeded-rye');
    expect(await found.json()).toMatchObject({ id: 7, name: 'Seeded Rye', allergens: ['gluten', 'sesame'] });

    const missing = await request.get('/api/bakes/garlic-doughnut');
    expect(missing.status()).toBe(404);
    expect(await missing.json()).toEqual({ error: { code: 'not-found', message: 'We do not bake that one.' } });
  });

  test('says how many of a bake are left, or a 404', async ({ request }) => {
    const found = await request.get('/api/stock/seeded-rye');
    expect(found.status()).toBe(200);
    const stock = await found.json();
    // The number moves every ten minutes, so the test checks its shape and range, not its value.
    expect(stock).toEqual({ slug: 'seeded-rye', available: expect.any(Number), checkedAt: expect.any(String) });
    expect(Number.isInteger(stock.available)).toBe(true);
    expect(stock.available).toBeGreaterThanOrEqual(1);
    expect(stock.available).toBeLessThanOrEqual(24);

    const missing = await request.get('/api/stock/garlic-doughnut');
    expect(missing.status()).toBe(404);
  });

  test('browsing stores nothing', async ({ request }) => {
    const response = await request.get('/api/sandbox');
    expect(await response.json()).toMatchObject({ id: null, expiresAt: null });
    expect(response.headers()['set-cookie']).toBeUndefined();
  });

  test('a basket lives in the sandbox named by the header', async ({ request, sandbox }) => {
    const headers = { 'X-Sandbox-Id': sandbox.id };
    const added = await request.post('/api/basket/items', { headers, data: { bakeId: 6, optionId: 'half', quantity: 2 } });
    expect(added.status()).toBe(201);
    expect(await added.json()).toMatchObject({ itemCount: 2, totalCents: 720 });

    const basket = await (await request.get('/api/basket', { headers })).json();
    expect(basket.items).toHaveLength(1);
  });

  test('rejects a quantity that is out of range', async ({ request, sandbox }) => {
    const response = await request.post('/api/basket/items', { headers: { 'X-Sandbox-Id': sandbox.id }, data: { bakeId: 1, quantity: 100 } });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toMatchObject({ code: 'validation', fields: { quantity: 'Out of range.' } });
  });

  test('an unknown sandbox id is an error, not a silent new sandbox', async ({ request }) => {
    const response = await request.get('/api/basket', { headers: { 'X-Sandbox-Id': 'sbx_does_not_exist' } });
    expect(response.status()).toBe(400);
    expect((await response.json()).error.code).toBe('unknown-sandbox');
  });

  test('signing in sets a session cookie', async ({ api }) => {
    const { email, password } = accounts.admin;
    const login = await api.post('/api/auth/login', { data: { email, password } });
    expect(login.status()).toBe(200);
    expect(login.headers()['set-cookie']).toContain('tb_session=');

    expect(await (await api.get('/api/auth/me')).json()).toEqual({
      user: { id: 'user-admin', email, name: 'Ada Admin', role: 'admin' },
    });
  });

  test('two sandboxes never see each other', async ({ playwright, baseURL }) => {
    const first = await playwright.request.newContext({ baseURL });
    const second = await playwright.request.newContext({ baseURL });
    await first.post('/api/sandbox');
    await second.post('/api/sandbox');

    await first.post('/api/basket/items', { data: { bakeId: 1 } });
    await first.put('/api/sandbox/switches', { data: { 'api-failure-rate': 100 } });

    expect((await first.get('/api/basket')).status()).toBe(500);
    const untouched = await second.get('/api/basket');
    expect(untouched.status()).toBe(200);
    expect(await untouched.json()).toMatchObject({ itemCount: 0 });

    await first.delete('/api/sandbox');
    await second.delete('/api/sandbox');
    await first.dispose();
    await second.dispose();
  });
});
