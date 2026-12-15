import type { Locator, Page } from '@playwright/test';

/** /login: the sign-in form. */
export class LoginPage {
  private readonly page: Page;

  readonly form: Locator;
  readonly email: Locator;
  readonly password: Locator;
  readonly signInButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;

    this.form = page.locator('form');
    this.email = page.getByLabel('Email address');
    this.password = page.getByLabel('Password');
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    // What the server says when it turns a sign-in down. Problems with one field are shown beside that field instead.
    this.error = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login');
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit();
  }

  async submit() {
    await this.signInButton.click();
  }
}
