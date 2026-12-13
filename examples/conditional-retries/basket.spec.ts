import { expect, test } from '../../tests/fixtures';

/**
 * Two tests that fail for different reasons. Only one of them deserves a retry.
 * The retry rules are in playwright.config.ts, next to this file.
 */

test('adds three knots to the basket', async ({ page, sandbox }) => {
  // The environment hiccups: every API call answers 500 on the first attempt, and works on a retry.
  await sandbox.setSwitches({ 'api-fails-first-attempts': 1 });

  // The fixture checks the response and fails with "…/api/basket/items answered 500".
  // That text is what the retry rule matches, so this test gets another go.
  await sandbox.addToBasket(4, 3);

  await page.goto('/basket');
  await expect(page.getByTestId('basket-total')).toHaveText('€10.20');
});

test('basket total is correct', async ({ page, sandbox }) => {
  // A real bug: the total is a cent short, on every attempt.
  await sandbox.setSwitches({ 'basket-total-rounding': true });
  await sandbox.addToBasket(4, 3);

  await page.goto('/basket');
  // Fails with Expected "€10.20", Received "€10.19". No rule matches that, so it is reported once and not retried.
  await expect(page.getByTestId('basket-total')).toHaveText('€10.20');
});
