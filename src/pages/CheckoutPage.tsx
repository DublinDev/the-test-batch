import { Link } from 'react-router';
import ui from '../styles/ui.module.css';
import { usePageTitle } from './usePageTitle';

/** Checkout arrives in the next phase: details, collection slot, and a payment form in an iframe on a second origin. */
export function CheckoutPage() {
  usePageTitle('Checkout');
  return (
    <div className={ui.narrow}>
      <h1>Checkout</h1>
      <div className={ui.notice}>
        <p>The checkout counter is still being built. Your basket is safe in the meantime.</p>
      </div>
      <Link to="/basket" className={ui.button}>
        Back to your basket
      </Link>
    </div>
  );
}
