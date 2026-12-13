import { expect, test } from '../../tests/fixtures';

/**
 * The same two tests as basket.spec.ts, with a longer hiccup.
 * They run under more-rules.config.ts, which has two retry rules.
 */

test('adds three knots to the basket', async ({ page, sandbox }) => {
  // The API answers 500 on the first three attempts, then recovers.
  await sandbox.setSwitches({ 'api-fails-first-attempts': 3 });

  // "…answered 500" matches both rules. The larger count wins, so this test gets three retries and passes on the last.
  await sandbox.addToBasket(4, 3);

  await page.goto('/basket');
  await expect(page.getByTestId('basket-total')).toHaveText('€10.20');
});

test('basket total is correct', async ({ page, sandbox }) => {
  // A real bug: the total is a cent short, on every attempt.
  await sandbox.setSwitches({ 'basket-total-rounding': true });
  await sandbox.addToBasket(4, 3);

  await page.goto('/basket');
  // Only the rule without a condition matches this failure, so it gets one retry and then fails for good.
  await expect(page.getByTestId('basket-total')).toHaveText('€10.20');
});
