# locateOnlyVisible

Since Playwright 1.66. With `locateOnlyVisible: true`, locators only find elements that are [visible](https://playwright.dev/docs/actionability#visible). It is off by default.

The page: every bake page, for example `/bakes/butter-croissant`, has two "Add to basket" buttons with the test id `add-to-basket`. The second sits in a sticky bar that appears once you scroll past the first. Until then it is in the DOM but hidden.

What to look at in [`add-to-basket.spec.ts`](add-to-basket.spec.ts):

- Without the option, `getByTestId('add-to-basket').click()` is a strict mode violation: 2 elements.
- With it, the hidden button is skipped and the click works.
- It does not fix every duplicate. Scroll down, the bar appears, and both buttons are visible, so the same click fails again. Visible also does not mean on screen: a button scrolled out of view still counts.

```bash
npx playwright test examples/locate-only-visible
```
