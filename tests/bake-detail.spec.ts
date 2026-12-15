import { expect, test } from './fixtures';

test.describe('bake detail', () => {
  test.beforeEach(async ({ bakeDetailPage }) => {
    await bakeDetailPage.goto('butter-croissant');
    await expect(bakeDetailPage.heading).toHaveText('Butter Croissant');
  });

  test('only the selected tab panel is visible, though all three are in the DOM', async ({ bakeDetailPage }) => {
    await expect(bakeDetailPage.allPanels).toHaveCount(3);
    await expect(bakeDetailPage.visiblePanel).toHaveCount(1);
    await expect(bakeDetailPage.visiblePanel).toContainText('laminated with cultured butter');

    await bakeDetailPage.openTab('Allergens');
    await expect(bakeDetailPage.tab('Allergens')).toHaveAttribute('aria-selected', 'true');
    await expect(bakeDetailPage.allergen('Gluten')).toHaveText('Yes');
    await expect(bakeDetailPage.allergen('Nuts')).toHaveText('No');

    // The description still exists. It is just hidden.
    const description = bakeDetailPage.allPanels.filter({ hasText: 'laminated with cultured butter' });
    await expect(description).toHaveCount(1);
    await expect(description).toBeHidden();
  });

  test('tabs can be changed with the arrow keys', async ({ page, bakeDetailPage }) => {
    await bakeDetailPage.tab('Description').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(bakeDetailPage.tab(/Reviews/)).toBeFocused();
    await expect(bakeDetailPage.reviews).toHaveCount(3);
  });

  test('the price follows the size and quantity', async ({ bakeDetailPage }) => {
    await expect(bakeDetailPage.price).toHaveText('€2.90');

    await bakeDetailPage.chooseSize('Box of 6');
    await expect(bakeDetailPage.price).toHaveText('€15.65');

    await bakeDetailPage.increaseQuantity();
    await expect(bakeDetailPage.quantity).toHaveValue('2');
    await expect(bakeDetailPage.price).toHaveText('€31.30');
  });

  test('adds the chosen size and quantity to the basket', async ({ bakeDetailPage, toasts, api }) => {
    await bakeDetailPage.chooseSize('Box of 4');
    await bakeDetailPage.setQuantity(3);
    await bakeDetailPage.addToBasket();
    await expect(toasts.message('added')).toContainText('3 × Butter Croissant (Box of 4)');

    // Check the effect through the API as well as the screen.
    const basket = await (await api.get('/api/basket')).json();
    expect(basket.items).toEqual([expect.objectContaining({ name: 'Butter Croissant', optionId: 'box-4', quantity: 3 })]);
  });

  test('a quick-add bar appears once the main button is scrolled past', async ({ page, bakeDetailPage, header }) => {
    await expect(bakeDetailPage.quickAddBar).toBeHidden();

    await page.mouse.wheel(0, 2000);
    await expect(bakeDetailPage.quickAddBar).toBeVisible();
    await expect(bakeDetailPage.quickAddBar).toContainText('Butter Croissant');

    // There are now two "Add to basket" buttons to choose from. Each adds one croissant.
    await bakeDetailPage.quickAdd();
    await expect(header.basketCount).toHaveText(/^1/);
    await bakeDetailPage.addToBasket();
    await expect(header.basketCount).toHaveText(/^2/);
  });

  test('a bake that does not exist shows a friendly message', async ({ bakeDetailPage }) => {
    await bakeDetailPage.goto('garlic-doughnut');
    await expect(bakeDetailPage.heading).toHaveText('We do not bake that one');
  });
});
