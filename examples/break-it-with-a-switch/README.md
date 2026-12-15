# Break it with a switch

A test can make the site misbehave on purpose. Every browser gets its own sandbox, and `PUT /api/sandbox/switches` turns on a bug or a chaos switch for that sandbox only. See [switches](../../docs/switches.md) for the full list.

```ts
await page.request.put('/api/sandbox/switches', { data: { 'sort-does-not-sort': true } });
```

What to look at in [`sort.spec.ts`](sort.spec.ts):

- Both tests do the same thing: sort the bakes by price, then check the prices go up.
- The first test passes.
- The second turns on `sort-does-not-sort` first. The dropdown still says "Price: low to high", but the order does not change, so the assertion fails. That is the failure you want to see: a test catching a real bug.

## Run it

From the top of the repo:

```bash
npx playwright test --config examples/break-it-with-a-switch/playwright.config.ts
```

It is not part of `npm test`, because one of its tests fails on purpose.

## What you should see

```
  ✓  1 … › sorts by price, low to high
  ✘  2 … › catches the "sort-does-not-sort" bug

  1 failed
  1 passed
```
