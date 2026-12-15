import type { Locator, Page } from '@playwright/test';
import { PaymentForm } from './components/payment-form';

/** /checkout: three steps. Your details, collection, then payment. */
export class CheckoutPage {
  private readonly page: Page;

  readonly emptyBasketMessage: Locator;
  readonly stepHeading: Locator;
  readonly steps: Locator;
  readonly problems: Locator;
  readonly problemList: Locator;
  readonly requiredNote: Locator;

  readonly fullName: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly cakeMessage: Locator;
  readonly cakeMessageCount: Locator;

  readonly shopSelect: Locator;
  readonly daySelect: Locator;

  readonly total: Locator;
  readonly payment: PaymentForm;
  readonly cardApproved: Locator;

  readonly continueButton: Locator;
  readonly backButton: Locator;
  readonly placeOrderButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.emptyBasketMessage = page.getByText('Your basket is empty, so there is nothing to check out yet.');
    // One heading at a time, such as "Step 1 of 3: Your details". The page moves focus to it on every step.
    this.stepHeading = page.getByRole('heading', { name: /^Step \d of 3/ });
    this.steps = page.getByRole('list', { name: 'Checkout steps' }).getByRole('listitem');
    this.problems = page.getByRole('alert');
    this.problemList = this.problems.getByRole('listitem');
    this.requiredNote = page.getByTestId('required-note');

    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email address');
    this.phone = page.getByLabel('Phone number');
    // Only offered when there is a cake in the basket.
    this.cakeMessage = page.getByLabel('Message on your cake');
    this.cakeMessageCount = page.getByTestId('cake-message-count');

    this.shopSelect = page.getByLabel('Collection shop');
    this.daySelect = page.getByLabel('Collection day');

    this.total = page.getByTestId('checkout-total');
    this.payment = new PaymentForm(page);
    this.cardApproved = page.getByText(/Card ending \d{4} approved\./);

    this.continueButton = page.getByRole('button', { name: 'Continue' });
    // "Back to basket" is a link on the first step, so the button needs an exact match.
    this.backButton = page.getByRole('button', { name: 'Back', exact: true });
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
  }

  async goto() {
    await this.page.goto('/checkout');
  }

  /** The visible text of a field's label, for checking how the label itself is drawn. */
  fieldLabel(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  collectionTime(time: string): Locator {
    return this.page.getByRole('radio', { name: time });
  }

  /** Step 1. Fills whichever details are given and leaves the others as they are. */
  async fillDetails(details: { name?: string; email?: string; phone?: string; cakeMessage?: string }) {
    if (details.name !== undefined) await this.fullName.fill(details.name);
    if (details.email !== undefined) await this.email.fill(details.email);
    if (details.phone !== undefined) await this.phone.fill(details.phone);
    if (details.cakeMessage !== undefined) await this.cakeMessage.fill(details.cakeMessage);
  }

  /**
   * Step 2. Without a shop it takes the first one on the list.
   * The days on offer depend on today's date, so the day is always picked by position.
   */
  async chooseCollection(collection: { shop?: string; time: string }) {
    await this.shopSelect.selectOption(collection.shop ? { label: collection.shop } : { index: 1 });
    await this.daySelect.selectOption({ index: 1 });
    await this.collectionTime(collection.time).check();
  }

  async continue() {
    await this.continueButton.click();
  }

  async back() {
    await this.backButton.click();
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }

  /** What an impatient customer does. */
  async placeOrderWithDoubleClick() {
    await this.placeOrderButton.dblclick();
  }
}
