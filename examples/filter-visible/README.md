# filter({ visible: true })

Since Playwright 1.51, `locator.filter()` takes a `visible` option. It keeps only the elements a visitor can see, which turns a locator that matches several elements into one that is safe to click.

```ts
const basketLink = page.getByTestId('basket-link').filter({ visible: true });
await basketLink.click();
```

## Why the site needs it

The menu is in the page twice: once in the header for wide screens, and once in the drawer for narrow ones. CSS shows one and hides the other, but both stay in the DOM. So `getByTestId('basket-link')` matches two elements on every page.

## Run it

From the top of the repo:

```bash
npx playwright test examples/filter-visible
```

## What to look at

`basket-link.spec.ts` has three tests:

| Test | Shows |
|---|---|
| a locator that matches two elements cannot be clicked | The problem. Clicking the unfiltered locator stops with a strict mode violation |
| filter({ visible: true }) keeps the one a visitor can see | The fix. One element is left, and the click goes through |
| role locators never saw the hidden copy | `getByRole` leaves out hidden elements by default, so it needs no filter |

## Worth knowing

- **The filter is checked again every time the locator is used.** On a phone-sized screen with the menu closed, neither link is visible and the locator matches nothing. Open the menu, and the same locator finds the link in the drawer.
- **`visible: false` does the opposite** and keeps only the hidden elements. On a wide screen that is the link in the drawer.

Both were checked on Playwright 1.66.0.
