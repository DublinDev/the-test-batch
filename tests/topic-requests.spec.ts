import { expect, test } from './fixtures';

/**
 * The request form on /learning/aviation, a static page outside the shop.
 * Requests are kept for good, so the tests that save one don't run against the hosted site.
 */
test.describe('Topic requests', () => {
  test('a visitor can request a topic', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Would leave a request in the real list.');
    await page.goto('/learning/aviation/');
    await page.getByLabel('What should the next film explain?').fill('How flight recorders work');
    await page.getByRole('button', { name: 'Send request' }).click();

    await expect(page.getByRole('status')).toHaveText('Thanks, your request is saved.');
    await expect(page.getByLabel('What should the next film explain?')).toHaveValue('');
  });

  test('shows why a request was refused and keeps the text', async ({ page }) => {
    await page.goto('/learning/aviation/');
    const topic = page.getByLabel('What should the next film explain?');
    await topic.fill('See https://example.com');
    await page.getByRole('button', { name: 'Send request' }).click();

    await expect(page.getByRole('status')).toHaveText('Leave out links.');
    await expect(topic).toHaveValue('See https://example.com');
  });

  test('says so when the request cannot be sent', async ({ page }) => {
    await page.route('**/api/topic-requests', (route) => route.abort());
    await page.goto('/learning/aviation/');
    await page.getByLabel('What should the next film explain?').fill('How flight recorders work');
    await page.getByRole('button', { name: 'Send request' }).click();

    await expect(page.getByRole('status')).toHaveText('That didn’t send. Please try again.');
  });

  test('refuses a topic that is too short, and never lists requests', async ({ request }) => {
    const short = await request.post('/api/topic-requests', { data: { topic: '  a  ' } });
    expect(short.status()).toBe(400);
    expect((await short.json()).error).toMatchObject({ code: 'validation', fields: { topic: 'Use 3 to 200 characters.' } });

    expect((await request.get('/api/topic-requests')).status()).toBe(404);
  });
});
