import { accounts, expect, test } from './fixtures';

test.describe('signing in', () => {
  test('a customer can sign in through the form', async ({ page, loginPage, accountPage, header }) => {
    await loginPage.goto();
    await loginPage.signIn(accounts.customer.email, accounts.customer.password);

    await expect(page).toHaveURL('/account');
    await expect(accountPage.welcomeHeading).toHaveText('Welcome back, Casey');
    await expect(header.link('Account')).toBeVisible();
  });

  test('empty fields are explained next to each field', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.submit();

    await expect(loginPage.email).toHaveAttribute('aria-invalid', 'true');
    await expect(loginPage.email).toHaveAccessibleDescription('Enter your email address.');
    await expect(loginPage.password).toHaveAccessibleDescription('Enter your password.');
    await expect(loginPage.email).toBeFocused();
  });

  test('a wrong password is rejected', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.signIn(accounts.customer.email, 'not-the-password');

    await expect(loginPage.error).toHaveText('That email and password do not match.');
    await expect(page).toHaveURL('/login');
  });

  test('a locked account cannot sign in', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.signIn(accounts.locked.email, accounts.locked.password);

    await expect(loginPage.error).toContainText('This account is locked');
  });

  test('the account page sends signed-out visitors to sign in, then back again', async ({ page, accountPage, loginPage }) => {
    await accountPage.goto();
    await expect(page).toHaveURL('/login?next=/account');

    await loginPage.signIn(accounts.customer.email, accounts.customer.password);
    await expect(page).toHaveURL('/account');
  });

  test('signing in through the API skips the form', async ({ accountPage, sandbox }) => {
    const user = await sandbox.loginAs('customer');
    expect(user.name).toBe('Casey Customer');

    await accountPage.goto();
    await expect(accountPage.welcomeHeading).toHaveText('Welcome back, Casey');
  });

  test('signing out returns to the shop', async ({ page, accountPage, header, sandbox }) => {
    await sandbox.loginAs('customer');
    await accountPage.goto();
    await accountPage.signOut();

    await expect(page).toHaveURL('/');
    await expect(header.link('Sign in')).toBeVisible();
  });

  test('the basket follows a visitor who signs in', async ({ basketPage, sandbox }) => {
    await sandbox.addToBasket(1, 2);
    await sandbox.loginAs('customer');
    await basketPage.goto();
    await expect(basketPage.row('Butter Croissant').root).toBeVisible();
  });
});

test.describe('roles', () => {
  test('an admin sees the admin area', async ({ adminPage, header, sandbox }) => {
    await sandbox.loginAs('admin');
    await adminPage.goto();
    await expect(adminPage.heading).toHaveText('Admin');
    await expect(adminPage.bakeRows).toHaveCount(16);
    await expect(header.link('Admin')).toBeVisible();
  });

  test('a customer is turned away from the admin area', async ({ adminPage, sandbox, api }) => {
    await sandbox.loginAs('customer');
    await adminPage.goto();
    await expect(adminPage.heading).toHaveText('Staff only');

    // The page is only the front door. The API has to refuse as well.
    expect((await api.get('/api/admin/bakes')).status()).toBe(403);
  });
});
