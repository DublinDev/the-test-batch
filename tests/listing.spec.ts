import { expect, test } from './fixtures';

test.describe('bakes listing', () => {
  test.beforeEach(async ({ bakesPage }) => {
    await bakesPage.goto();
  });

  test('shows the first six of sixteen bakes', async ({ bakesPage }) => {
    await expect(bakesPage.resultCount).toHaveText('16 bakes');
    await expect(bakesPage.cards).toHaveCount(6);
    await expect(bakesPage.cardHeadings.first()).toHaveText('Butter Croissant');
  });

  test('search waits for a pause in typing, then filters', async ({ page, bakesPage }) => {
    await bakesPage.search('croissant');

    // No sleep needed: the assertion retries until the debounced search has come back.
    await expect(bakesPage.resultCount).toHaveText('3 bakes');
    await expect(bakesPage.cardHeadings).toHaveText(['Butter Croissant', 'Almond Croissant', 'Pain au Chocolat']);
    await expect(page).toHaveURL(/q=croissant/);
  });

  test('a search with no matches explains itself', async ({ bakesPage }) => {
    await bakesPage.search('pizza');
    await expect(bakesPage.noMatchesHeading).toBeVisible();

    await bakesPage.clearFilters();
    await expect(bakesPage.resultCount).toHaveText('16 bakes');
    await expect(bakesPage.searchBox).toHaveValue('');
  });

  test('category and dietary filters combine', async ({ bakesPage }) => {
    await bakesPage.filterByCategory('Bread');
    await expect(bakesPage.resultCount).toHaveText('5 bakes');

    await bakesPage.filterByDietary('Gluten free');
    await expect(bakesPage.resultCount).toHaveText('1 bake');
    await expect(bakesPage.cardHeadings).toHaveText(['Gluten Free Oat Loaf']);
  });

  test('sorts by price, low to high', async ({ bakesPage }) => {
    await bakesPage.sortBy('Price: low to high');
    await expect(bakesPage.cardHeadings.first()).toHaveText('Almond Shortbread');

    const prices = (await bakesPage.prices.allTextContents()).map((text) => Number(text.replace('€', '')));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('pages through the results', async ({ page, bakesPage }) => {
    await expect(bakesPage.previousButton).toBeDisabled();

    await bakesPage.goToPage(3);
    await expect(bakesPage.cards).toHaveCount(4);
    await expect(bakesPage.pageButton(3)).toHaveAttribute('aria-current', 'page');
    await expect(bakesPage.nextButton).toBeDisabled();
    await expect(page).toHaveURL(/page=3/);
  });

  test('adds one particular bake from a grid of identical buttons', async ({ bakesPage, toasts, header }) => {
    // Six cards, six "Add to basket" buttons. card() picks the card first, then the button inside it.
    await expect(bakesPage.addToBasketButtons).toHaveCount(6);
    await bakesPage.card('Cinnamon Knot').addToBasket();

    // The toast removes itself after four seconds, so assert on it straight away.
    await expect(toasts.message('added to your basket')).toHaveText('Cinnamon Knot added to your basket.');
    await expect(header.basketCount).toHaveText(/^1/);
  });

  test('filters can be opened straight from a link', async ({ bakesPage }) => {
    await bakesPage.goto({ category: 'cakes', sort: 'name' });
    await expect(bakesPage.category('Cakes')).toBeChecked();
    await expect(bakesPage.sortSelect).toHaveValue('name');
    await expect(bakesPage.cardHeadings).toHaveText([
      'Carrot and Walnut Cake',
      'Chocolate Celebration Cake',
      'Lemon Drizzle Cake',
      'Vegan Chocolate Brownie',
    ]);
  });
});
