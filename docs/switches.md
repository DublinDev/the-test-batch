# Bug and chaos switches

Every switch is off by default and stored per sandbox. Set them in the "Live switches" panel, which opens beside any page from the Test tools strip, on the `/control` page, or through the API:

```ts
await request.put('/api/sandbox/switches', { data: { 'basket-total-rounding': true } });
```

In tests, use the fixture: `await sandbox.setSwitches({ 'api-delay': 2000 })`.

The sandbox endpoints themselves are never delayed or failed, so a switch can always be turned off again.

| Switch | Values | What it does | Where to see it |
|---|---|---|---|
| `api-delay` | `0`, `500`, `2000`, `5000` | Adds that many milliseconds to every API call | Skeletons on `/bakes` stay on screen |
| `api-failure-rate` | `0`, `20`, `50`, `100` | That percentage of API calls return a 500. The pattern is seeded: a fresh sandbox always fails the same calls, and changing any switch restarts the pattern | Error with "Try again" on `/bakes` |
| `api-fails-first-attempts` | `0`, `1`, `2`, `3` | Every API call returns a 500 until the sandbox reaches that attempt number. A sandbox is told its attempt when it is created, and the test fixture passes `testInfo.retry`, so a test fails that many times and then passes | Error with "Try again" on `/bakes`, then a pass on the retry. See [Failing, then passing on a retry](#failing-then-passing-on-a-retry) |
| `search-out-of-order` | `true`, `false` | Shorter searches answer more slowly, the search box stops waiting for a pause, and the page shows whichever response arrived last | Type "croissant" on `/bakes` and the results end up being those for "c" |
| `random-ids` | `true`, `false` | Element ids get a random suffix on every page load and `data-testid` attributes are removed. The `/control` page is not affected | Any page |
| `newsletter-popup` | `true`, `false` | A modal popup opens between 1 and 6 seconds after each page and blocks clicks | Any page |
| `late-banner` | `true`, `false` | A banner appears 1.2 seconds after each page and pushes the content down | Any page |
| `basket-total-rounding` | `true`, `false` | The basket total is calculated in floating point and rounded down. Line totals stay correct | Three Cinnamon Knots: lines say €10.20, total says €10.19 |
| `sort-does-not-sort` | `true`, `false` | The sort dropdown changes but the order does not | `/bakes` |
| `search-drops-first-letter` | `true`, `false` | Search ignores the first character | Searching "rye" finds 3 bakes instead of 1 |
| `double-submit-order` | `true`, `false` | The "Place order" button stays live while the order is sent, the server takes longer, and it accepts the same payment twice | Double-click "Place order" and two orders appear in `/account` or `/api/orders` |
| `shifted-button` | `true`, `false` | Every "Add to basket" button sits 3 pixels lower and 2 pixels further right. Nothing else moves and no text changes | `/bakes` and any bake page. Made for screenshot comparisons |
| `missing-labels` | `true`, `false` | Labels are no longer linked to their fields, and icon-only buttons (close, dismiss, the quantity plus and minus) lose their names. The pages look exactly the same. The `/control` page is not affected | `getByLabel('Email address')` on `/login` finds nothing, and an aria snapshot of the page changes |

`tests/switches.spec.ts` has at least one test per switch.

## Failing, then passing on a retry

`api-failure-rate` is seeded, and every test gets a fresh sandbox. So a test that fails because of it fails in exactly the same way on every retry. That is right for reproducing a failure, and no use for showing what retries do.

`api-fails-first-attempts` is the switch for that. A sandbox has an attempt number, set when it is created:

```ts
await request.post('/api/sandbox', { data: { attempt: 1 } });
```

The fixture in `tests/fixtures.ts` sends `testInfo.retry`, so nothing extra is needed in a test:

```ts
test.describe.configure({ retries: 2 });

test('the listing loads', async ({ page, sandbox }) => {
  await sandbox.setSwitches({ 'api-fails-first-attempts': 2 });
  await page.goto('/bakes');
  await expect(page.getByRole('article')).toHaveCount(6);
});
```

This fails on the first run and on the first retry, passes on the second retry, and is reported as flaky. A test that fails because of a functional bug switch, such as `basket-total-rounding`, still fails on every attempt.

A sandbox made in a browser is always attempt 0, so on the `/control` page this switch behaves like a failure rate of 100%.

