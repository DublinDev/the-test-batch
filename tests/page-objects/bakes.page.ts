import type { Locator, Page } from '@playwright/test';
import { BakeCard } from './components/bake-card';

/** /bakes: the listing, with search, filters, sorting and paging. */
export class BakesPage {
  private readonly page: Page;

  readonly heading: Locator;
  readonly searchBox: Locator;
  readonly sortSelect: Locator;
  readonly clearFiltersButton: Locator;
  readonly resultCount: Locator;
  readonly noMatchesHeading: Locator;
  readonly results: Locator;
  readonly skeletons: Locator;
  readonly error: Locator;
  readonly tryAgainButton: Locator;
  readonly cards: Locator;
  readonly firstCard: BakeCard;
  readonly cardHeadings: Locator;
  readonly prices: Locator;
  readonly dietaryTags: Locator;
  readonly addToBasketButtons: Locator;
  readonly previousButton: Locator;
  readonly nextButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.heading = page.getByRole('heading', { level: 1 });
    this.searchBox = page.getByRole('searchbox', { name: 'Search bakes' });
    this.sortSelect = page.getByLabel('Sort by');
    this.clearFiltersButton = page.getByRole('button', { name: 'Clear filters' });
    this.resultCount = page.getByTestId('result-count');
    this.noMatchesHeading = page.getByRole('heading', { name: 'No bakes match your search' });

    // While the bakes load, the results are marked busy and grey placeholders stand in for the cards.
    this.results = page.getByRole('region', { name: 'Results' });
    this.skeletons = page.getByTestId('bake-skeletons');
    this.error = page.getByRole('alert');
    this.tryAgainButton = page.getByRole('button', { name: 'Try again' });

    this.cards = page.getByRole('article');
    this.firstCard = new BakeCard(this.cards.first());
    this.cardHeadings = this.cards.getByRole('heading');
    this.prices = page.getByTestId('bake-price');
    this.dietaryTags = page.getByRole('list', { name: 'Dietary information' }).getByRole('listitem');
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

  /** Types one key at a time, as a person does, so the listing starts searching before the word is finished. */
  async typeIntoSearch(text: string, delay = 80) {
    await this.searchBox.pressSequentially(text, { delay });
  }

  async tryAgain() {
    await this.tryAgainButton.click();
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
