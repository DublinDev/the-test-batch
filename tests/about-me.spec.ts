import { existsSync } from 'node:fs';
import { expect, test } from './fixtures';

/**
 * /about-me exists only where the site owner's private profile file does (see src/content/profile.ts),
 * so most copies of the site have no such page. These tests never mention what the profile says.
 */
const testingPublicSite = process.env.BASE_URL?.includes('thetestbatch.com') ?? false;
const hasProfile = testingPublicSite || (!process.env.BASE_URL && existsSync('src/content/profile.private.ts'));

test.describe('about me, on the public site', () => {
  test.skip(!hasProfile, 'This copy of the site has no private profile file.');

  test('is reachable from the about page and from the footer', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Who made this' }).click();
    await expect(page).toHaveURL('/about-me');
    await expect(page.getByRole('navigation', { name: 'Profile sections' })).toBeVisible();

    await page.goto('/about');
    await page.getByText('It is built and maintained by').getByRole('link').click();
    await expect(page).toHaveURL('/about-me');
  });

  test('every section link leads to its section', async ({ page }) => {
    await page.goto('/about-me');
    const links = page.getByRole('navigation', { name: 'Profile sections' }).getByRole('link');
    await expect(links).toHaveText(['About', 'Experience', 'Projects', 'Skills', 'Credentials', 'Personal']);

    for (const name of await links.allTextContents()) {
      await links.filter({ hasText: name }).click();
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeInViewport();
    }
  });

  test('publishes no email address', async ({ page }) => {
    await page.goto('/about-me');
    await expect(page.getByRole('navigation', { name: 'Profile sections' })).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.getByRole('main')).not.toContainText('@');
  });
});

test.describe('about me, on a copy of the site', () => {
  test.skip(hasProfile, 'This copy of the site has a private profile file.');

  test('does not exist, and nothing links to it', async ({ page }) => {
    await page.goto('/about-me');
    await expect(page.getByRole('heading', { name: 'That page is not on the menu' })).toBeVisible();

    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1, name: 'About this site' })).toBeVisible();
    await expect(page.locator('a[href="/about-me"]')).toHaveCount(0);
  });
});
