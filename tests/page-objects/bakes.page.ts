import type { Locator, Page } from '@playwright/test';
import { BakeCard } from './components/bake-card';

/** /bakes: the listing, with search, filters, sorting and paging. */
export class BakesPage {
  private readonly page: Page;

  readonly searchBox: Locator;
  readonly sortSelect: Locator;
  readonly clearFiltersButton: Locator;
  readonly resultCount: Locator;
  readonly noMatchesHeading: Locator;
  readonly cards: Locator;
  readonly cardHeadings: Locator;
  readonly prices: Locator;
  readonly addToBasketButtons: Locator;
  readonly previousButton: Locator;
  readonly nextButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.searchBox = page.getByRole('searchbox', { name: 'Search bakes' });
    this.sortSelect = page.getByLabel('Sort by');
    this.clearFiltersButton = page.getByRole('button', { name: 'Clear filters' });
    this.resultCount = page.getByTestId('result-count');
    this.noMatchesHeading = page.getByRole('heading', { name: 'No bakes match your search' });

    this.cards = page.getByRole('article');
    this.cardHeadings = this.cards.getByRole('heading');
    this.prices = page.getByTestId('bake-price');
    this.addToBasketButtons = page.getByRole('button', { name: 'Add to basket' });

    const pagination = page.getByRole('navigation', { name: 'Pagination' });
    this.previousButton = pagination.getByRole('button', { name: 'Previous' });
    this.nextButton = pagination.getByRole('button', { name: 'Next' });
  }

  /** Opens the listing. Filters go in the address, for example goto({ category: 'cakes', sort: 'name' }). */
  async goto(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    await this.page.goto(query ? `/bakes?${query}` : '/bakes');
  }

  /** The card for one bake. Every card has the same button, so pick the card first, then the button inside it. */
  card(name: string): BakeCard {
    return new BakeCard(this.cards.filter({ has: this.page.getByRole('heading', { name }) }));
  }

  category(name: string): Locator {
    return this.page.getByRole('radio', { name });
  }

  dietary(name: string): Locator {
    return this.page.getByRole('checkbox', { name });
  }

  pageButton(number: number): Locator {
    return this.page.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: `Page ${number}` });
  }

  /** Types into the search box. The listing searches by itself once the typing stops. */
  async search(text: string) {
    await this.searchBox.fill(text);
  }

  async clearFilters() {
    await this.clearFiltersButton.click();
  }

  async filterByCategory(name: string) {
    await this.category(name).check();
  }

  async filterByDietary(name: string) {
    await this.dietary(name).check();
  }

  async sortBy(label: string) {
    await this.sortSelect.selectOption({ label });
  }

  async goToPage(number: number) {
    await this.pageButton(number).click();
  }
}
