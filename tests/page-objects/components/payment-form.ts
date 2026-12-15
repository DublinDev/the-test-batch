import type { FrameLocator, Locator, Page } from '@playwright/test';

/**
 * The card form on the last checkout step.
 * It is served by Crumb Pay from a different origin, inside an iframe, so every locator here goes through the frame.
 */
export class PaymentForm {
  readonly cardNumber: Locator;
  readonly expiry: Locator;
  readonly securityCode: Locator;
  readonly payButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    const frame: FrameLocator = page.frameLocator('iframe[title="Secure payment"]');

    this.cardNumber = frame.getByLabel('Card number');
    this.expiry = frame.getByLabel('Expiry date');
    this.securityCode = frame.getByLabel('Security code');
    // The button's name includes the amount, such as "Pay €32.00".
    this.payButton = frame.getByRole('button', { name: /^Pay/ });
    this.error = frame.getByRole('alert');
  }

  /** Fills whichever card fields are given and leaves the others as they are. */
  async fill(card: { number?: string; expiry?: string; securityCode?: string }) {
    if (card.number !== undefined) await this.cardNumber.fill(card.number);
    if (card.expiry !== undefined) await this.expiry.fill(card.expiry);
    if (card.securityCode !== undefined) await this.securityCode.fill(card.securityCode);
  }

  async submit() {
    await this.payButton.click();
  }

  /** Pays with a card that is fine apart, possibly, from its number. */
  async pay(number: string) {
    await this.fill({ number, expiry: '12/39', securityCode: '123' });
    await this.submit();
  }
}
