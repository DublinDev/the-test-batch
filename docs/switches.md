# Bug and chaos switches

Every switch is off by default and stored per sandbox. Set them on the `/control` page, or through the API:

```ts
await request.put('/api/sandbox/switches', { data: { 'basket-total-rounding': true } });
```

In tests, use the fixture: `await sandbox.setSwitches({ 'api-delay': 2000 })`.

The sandbox endpoints themselves are never delayed or failed, so a switch can always be turned off again.

| Switch | Values | What it does | Where to see it |
|---|---|---|---|
| `api-delay` | `0`, `500`, `2000`, `5000` | Adds that many milliseconds to every API call | Skeletons on `/bakes` stay on screen |
| `api-failure-rate` | `0`, `20`, `50`, `100` | That percentage of API calls return a 500. The pattern is seeded: a fresh sandbox always fails the same calls, and changing any switch restarts the pattern | Error with "Try again" on `/bakes` |
| `search-out-of-order` | `true`, `false` | Shorter searches answer more slowly, the search box stops waiting for a pause, and the page shows whichever response arrived last | Type "croissant" on `/bakes` and the results end up being those for "c" |
| `random-ids` | `true`, `false` | Element ids get a random suffix on every page load and `data-testid` attributes are removed. The `/control` page is not affected | Any page |
| `newsletter-popup` | `true`, `false` | A modal popup opens between 1 and 6 seconds after each page and blocks clicks | Any page |
| `late-banner` | `true`, `false` | A banner appears 1.2 seconds after each page and pushes the content down | Any page |
| `basket-total-rounding` | `true`, `false` | The basket total is calculated in floating point and rounded down. Line totals stay correct | Three Cinnamon Knots: lines say €10.20, total says €10.19 |
| `sort-does-not-sort` | `true`, `false` | The sort dropdown changes but the order does not | `/bakes` |
| `search-drops-first-letter` | `true`, `false` | Search ignores the first character | Searching "rye" finds 3 bakes instead of 1 |
| `double-submit-order` | `true`, `false` | The "Place order" button stays live while the order is sent, the server takes longer, and it accepts the same payment twice | Double-click "Place order" and two orders appear in `/account` or `/api/orders` |

`tests/switches.spec.ts` has one test per switch.
