# Mock the stock

`page.route()` lets a test answer a network request itself. Use it when the page shows data the test does not control.

```ts
await page.route('**/api/stock/butter-croissant', (route) =>
  route.fulfill({ json: { slug: 'butter-croissant', available: 1 } }),
);
```

## Why the site needs it

Every bake page asks `GET /api/stock/:slug` how many are left, and shows one of four things:

| The API says | The page shows |
|---|---|
| `available` is 6 or more | In stock |
| `available` is 1 to 5 | Only 3 left |
| `available` is 0 | Out of stock, and "Add to basket" is disabled |
| An error, or no answer | We could not check the stock just now, with a "Check again" button |

The real number moves every ten minutes and is the same for everyone. No switch sets it, and it is never 0. So a test cannot arrange "Out of stock" on the real site, and cannot even know which of the first two it will get. The mock replaces that one request. The page, the bake and the basket are still the real thing.

## Run it

From the top of the repo:

```bash
npx playwright test examples/mock-the-stock
```

## What to look at

`stock.spec.ts`, top to bottom:

| Test | Shows |
|---|---|
| without a mock, the test can only say what the stock might be | The problem. The best assertion available is a pattern |
| plenty, one, none on the shelf | `route.fulfill({ json })`: one line of data picks the state |
| a failed stock check says so | `route.fulfill({ status: 500 })`: an error from the server |
| a request that never arrives | `route.abort()`: a dropped connection |
| "Check again" recovers | `{ times: 1 }`: mock the first request, let the next one through |
| the real answer can be changed on its way to the page | `route.fetch()`: take the real response and change one field |

## Worth knowing

- **Set the route before `page.goto()`.** The page asks for the stock as it loads, and a route added afterwards is too late.
- **Only the browser is mocked.** `page.request.get('/api/stock/butter-croissant')` still gets the real answer, because requests the test sends itself do not go through `page.route()`.
- **A mock can lie.** The test now passes whatever the real API does. If the API renamed `available`, these tests would stay green, so keep at least one check against the real response. `tests/api.spec.ts` has one.

Checked on Playwright 1.66.0.
