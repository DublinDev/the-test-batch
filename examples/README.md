# Examples

One Playwright feature per folder. Each test can be read on its own: it imports only from `@playwright/test`, the locators are written in the test, and any setup is a call you can see.

For a complete suite, built with page objects, see [`tests/`](../tests).

| Example | Since Playwright | Shows |
|---|---|---|
| [`mock-the-stock`](mock-the-stock) | any | `page.route()`: answering the stock request from the test, to see "Only 1 left", "Out of stock" and a failed check on demand |
| [`break-it-with-a-switch`](break-it-with-a-switch) | any | Turning on a bug switch through the API so a test fails on purpose. Has its own config |
| [`conditional-retries`](conditional-retries) | 1.66 | Retry rules: a 500 from the environment is retried, a real bug is not. Also two rules at once, where the largest matching count applies. Fails on purpose, so it has its own config |
| [`locate-only-visible`](locate-only-visible) | 1.66 | `locateOnlyVisible`: hidden duplicates, like a sticky "Add to basket" bar, stop making locators ambiguous. Also where it still fails |
| [`filter-visible`](filter-visible) | 1.51 | `filter({ visible: true })`: picking the one basket link a visitor can see when the DOM holds two |

## Run them

From the top of the repo:

```bash
npm run test:examples                           # every example that is meant to pass
npx playwright test examples/filter-visible     # one example
```

The site is built and started for you. An example with its own `playwright.config.ts` is left out of both commands; its README gives the command to run it and says what you should see.

## How an example is written

- **Imports come from `@playwright/test`, or from a file in the same folder.** Never from `tests/`, and no page objects.
- **Every test already has the site to itself.** Playwright gives each test a new browser context, and the site gives a browser its own sandbox (basket, session, switches) the first time it changes something.
- **Setup is a call in the test.** To turn on a [switch](../docs/switches.md), for example:

  ```ts
  await page.request.put('/api/sandbox/switches', { data: { 'late-banner': true } });
  ```

- **The cookie banner is dismissed for you.** The `examples` project in [`playwright.config.ts`](../playwright.config.ts) stores the choice before each test. That is the only setup an example does not show.
- **Examples pass, and run with `npm test`.** One that has to fail to make its point gets its own `playwright.config.ts` in its folder, which takes it out of `npm test`.
- **The folder is named after the feature, the spec after what it tests.** Each folder has a README saying what to look at.
