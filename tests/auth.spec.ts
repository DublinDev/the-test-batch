import { accounts, expect, test } from './fixtures';

test.describe('signing in', () => {
  test('a customer can sign in through the form', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(accounts.customer.email);
    await page.getByLabel('Password').fill(accounts.customer.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL('/account');
    await expect(page.getByRole('heading', { name: 'Welcome back, Casey' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Account' })).toBeVisible();
  });

  test('empty fields are explained next to each field', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();

    const email = page.getByLabel('Email address');
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription('Enter your email address.');
    await expect(page.getByLabel('Password')).toHaveAccessibleDescription('Enter your password.');
    await expect(email).toBeFocused();
  });

  test('a wrong password is rejected', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(accounts.customer.email);
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('alert')).toHaveText('That email and password do not match.');
    await expect(page).toHaveURL('/login');
  });

  test('a locked account cannot sign in', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(accounts.locked.email);
    await page.getByLabel('Password').fill(accounts.locked.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('alert')).toContainText('This account is locked');
  });

  test('the account page sends signed-out visitors to sign in, then back again', async ({ page }) => {
    await page.goto('/account');
    await expect(page).toHaveURL('/login?next=/account');

    await page.getByLabel('Email address').fill(accounts.customer.email);
    await page.getByLabel('Password').fill(accounts.customer.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/account');
  });

  test('signing in through the API skips the form', async ({ page, sandbox }) => {
    const user = await sandbox.loginAs('customer');
    expect(user.name).toBe('Casey Customer');

    await page.goto('/account');
    await expect(page.getByRole('heading', { name: 'Welcome back, Casey' })).toBeVisible();
  });

  test('signing out returns to the shop', async ({ page, sandbox }) => {
    await sandbox.loginAs('customer');
    await page.goto('/account');
    await page.getByRole('button', { name: 'Sign out' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Sign in' })).toBeVisible();
  });

  test('the basket follows a visitor who signs in', async ({ page, sandbox }) => {
    await sandbox.addToBasket(1, 2);
    await sandbox.loginAs('customer');
    await page.goto('/basket');
    await expect(page.getByRole('row', { name: /Butter Croissant/ })).toBeVisible();
  });
});

test.describe('roles', () => {
  test('an admin sees the admin area', async ({ page, sandbox }) => {
    await sandbox.loginAs('admin');
    await page.goto('/admin');
    await expect(page.getByRole('heading', { level: 1, name: 'Admin' })).toBeVisible();
    // One header row plus sixteen bakes.
    await expect(page.getByRole('table', { name: 'All bakes' }).getByRole('row')).toHaveCount(17);
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Admin' })).toBeVisible();
  });

  test('a customer is turned away from the admin area', async ({ page, sandbox, api }) => {
    await sandbox.loginAs('customer');
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Staff only' })).toBeVisible();

    // The page is only the front door. The API has to refuse as well.
    expect((await api.get('/api/admin/bakes')).status()).toBe(403);
  });
});
