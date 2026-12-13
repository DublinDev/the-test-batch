# Conditional retries

Playwright 1.66 lets `retries` be a list of rules. Each rule has a `count` and an optional `condition`, a regular expression that is matched against the error message of the attempt that just failed. So a suite can retry the failures that are the environment's fault and report real bugs straight away.

```ts
// playwright.config.ts
export default defineConfig({
  retries: [{ count: 2, condition: /answered 5\d\d/ }],
});
```

## Run it

From the top of the repo:

```bash
npx playwright test --config examples/conditional-retries/playwright.config.ts
```

It is not part of `npm test`, because one of its tests fails on purpose.

## What you should see

```
  ✘  1 … › adds three knots to the basket
  ✓  2 … › adds three knots to the basket (retry #1)
  ✘  3 … › basket total is correct

  1 failed
  1 flaky
```

| Test | Why it fails | Error message | Retried? |
|---|---|---|---|
| adds three knots to the basket | The `api-fails-first-attempts` switch makes the API answer 500 on the first attempt | `…/api/basket/items answered 500` | Yes. The rule matches, and the retry passes |
| basket total is correct | The `basket-total-rounding` switch makes the total a cent short | `Expected: "€10.20"  Received: "€10.19"` | No. Nothing matches, so it fails once |

With plain `retries: 2` the same file takes five runs, three of them the same real bug.

## More than one rule

`more-rules.config.ts` has two rules, in the shape the Playwright docs use:

```ts
retries: [
  { count: 1 }, // any failure
  { count: 3, condition: /answered 5\d\d/ }, // a 5xx from the API
],
```

```bash
npx playwright test --config examples/conditional-retries/more-rules.config.ts
```

It runs `more-rules.spec.ts`: the same two tests, except the API now answers 500 on the first three attempts.

```
  ✘  1 … › adds three knots to the basket
  ✘  2 … › adds three knots to the basket (retry #1)
  ✘  3 … › adds three knots to the basket (retry #2)
  ✓  4 … › adds three knots to the basket (retry #3)
  ✘  5 … › basket total is correct
  ✘  6 … › basket total is correct (retry #1)

  1 failed
  1 flaky
```

The largest matching count applies. The 500 matches both rules, so that test gets three retries. The real bug matches only the rule without a condition, so it gets one. Swapping the order of the two rules changes nothing.

## Worth knowing

These were all checked on Playwright 1.66.0.

- **A failure that matches no rule gets no retries.** If you want a safety net for everything else, add a rule without a condition, such as `{ count: 1 }`.
- **The rule only sees the error message.** The first test is retried because the fixture in `tests/fixtures.ts` puts the status code into its error. The same outage seen only through the page fails as an ordinary assertion, such as "Expected: 6, Received: 0", and is not retried.
- **Keep the pattern narrow.** `/Timeout/` looks like an infrastructure pattern, but every failed locator assertion prints a `Timeout:` line, so it retries real bugs too.
- **The latest attempt decides.** A test that fails with a 500 and then with a real assertion failure stops retrying there.
- **`--retries` on the command line replaces the whole list.** `--retries=2` brings back blind retries, and `--retries=0` turns them all off.
- **A list also works in `test.describe.configure()`**, but the 1.66.0 type definitions only accept a number there, so TypeScript complains.

`playwright.config.ts` has two other settings commented out to try.
