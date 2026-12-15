# The reference suite

These tests cover the whole site and always pass. They are written the way a suite for a real project is: with page objects.

To see one Playwright feature on its own, with nothing hidden in another file, look in [`examples/`](../examples) instead.

## How a test reads

```ts
import { expect, test } from './fixtures';

test('adds one particular bake from a grid of identical buttons', async ({ bakesPage, toasts, header }) => {
  await bakesPage.goto();
  await bakesPage.card('Cinnamon Knot').addToBasket();

  await expect(toasts.message('added to your basket')).toHaveText('Cinnamon Knot added to your basket.');
  await expect(header.basketCount).toHaveText(/^1/);
});
```

The test asks for the page objects it needs by name. It says what the visitor does and what should be true afterwards. How each element is found is in the page object.

## Where things are

| Path | Holds |
|---|---|
| `*.spec.ts` | The tests, one file per area of the site |
| `fixtures.ts` | What a test can ask for: a sandbox on the site, an API client, and every page object |
| `page-objects/*.page.ts` | One class per page, such as `BasketPage` for `/basket` |
| `page-objects/components/` | Pieces that appear on more than one page: the header, the toasts, a bake card, the payment form |

## The rules

1. **Page objects hold locators and actions. Tests hold the assertions.** There is no `expect` in a page object.
2. **A field is a locator**, there to be asserted on: `basketPage.total`.
3. **A method is something a visitor does** (`bakesPage.search('croissant')`), or a way to pick one thing by name (`basketPage.row('Cinnamon Knot')`).
4. **One plain class per page, with no base class.** Layout that pages share is its own small class, and a test asks for it separately.
5. **A locator trick lives in the page object, next to a comment that explains it.** The menu is in the page twice, for example, and `SiteHeader` is the one place that deals with it.
6. **When a test does something for its own sake** (measures an element, reads its styles, clicks with a short timeout to prove the click is blocked), it uses the locator field directly. Those are not things a visitor does, so they are not methods.

## Where locators are still written in the test

- **`api.spec.ts`** never opens a page.
- **Pages that are only text and links:** About, About me, the "not found" page and the API reference. A page object for them would add a file and remove nothing.
- **Tests about the markup itself.** With the `random-ids` or `missing-labels` switch on, the usual locators stop working, and that is what the test shows. The locator is the subject, so it stays in view.

## Adding to the suite

- **A test for a page that has a page object:** name the page object in the test's arguments. Add a field or a method to it if the test needs one.
- **A new page:** write its class in `page-objects/`, then add it to `PageObjects` and to the list of fixtures in `fixtures.ts`. Each takes one line.

```bash
npx playwright test tests/basket.spec.ts
```
