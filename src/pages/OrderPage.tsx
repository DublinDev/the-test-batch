import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { Order } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export const STATUS_LABELS: Record<string, string> = {
  received: 'Received',
  baking: 'Baking',
  ready: 'Ready to collect',
  collected: 'Collected',
};

export const formatDay = (date: string) =>
  new Intl.DateTimeFormat('en-IE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

export function OrderPage() {
  const { number } = useParams();
  const [params] = useSearchParams();
  const { testId } = useMarkup();
  const justPlaced = params.get('placed') === '1';
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  usePageTitle(number ? `Order ${number}` : 'Order');

  useEffect(() => {
    setStatus('loading');
    api<Order>(`/api/orders/${number}`)
      .then((result) => {
        setOrder(result);
        setStatus('ready');
      })
      .catch((err) => setStatus(err instanceof ApiFailure && err.status === 404 ? 'missing' : 'error'));
  }, [number]);

  if (status === 'loading') return <p role="status">Loading your order...</p>;
  if (status !== 'ready' || !order) {
    return (
      <div className={ui.narrow}>
        <h1>{status === 'missing' ? 'We could not find that order' : 'This order could not be loaded'}</h1>
        <p>{status === 'missing' ? 'Check the order number, or sign in to the account you ordered with.' : 'Something went wrong on our side. Try again in a moment.'}</p>
        <Link to="/account" className={ui.button}>
          Go to your account
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.checkout}>
      {justPlaced ? (
        <>
          <h1>Thank you, {order.name.split(' ')[0]}. Your order is confirmed.</h1>
          <p className={styles.paid} role="status">
            Your order number is <strong {...testId('order-number')}>{order.number}</strong>. We have sent a confirmation to {order.email}. You can read it in{' '}
            <Link to="/inbox">the inbox</Link>.
          </p>
        </>
      ) : (
        <h1>
          Order <span {...testId('order-number')}>{order.number}</span>
        </h1>
      )}

      <div className={`${ui.card} ${styles.panel}`}>
        <dl className={styles.facts}>
          <dt>Status</dt>
          <dd {...testId('order-status')}>{STATUS_LABELS[order.status]}</dd>
          <dt>Collect from</dt>
          <dd>{order.shopName}</dd>
          <dt>Collection time</dt>
          <dd>
            {formatDay(order.date)} at {order.time}
          </dd>
          <dt>Paid with</dt>
          <dd>Card ending {order.cardLast4}</dd>
          {order.cakeMessage && (
            <>
              <dt>Message on your cake</dt>
              <dd>{order.cakeMessage}</dd>
            </>
          )}
        </dl>

        <table>
          <caption className="visually-hidden">Items in order {order.number}</caption>
          <thead>
            <tr>
              <th scope="col">Bake</th>
              <th scope="col">Quantity</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((line) => (
              <tr key={line.id}>
                <td>
                  {line.name} <span className={ui.muted}>({line.optionLabel})</span>
                </td>
                <td>{line.quantity}</td>
                <td>{formatPrice(line.lineTotalCents)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                Total paid
              </th>
              <td>
                <strong>{formatPrice(order.totalCents)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p style={{ marginTop: '1.5rem' }}>
        <Link to="/bakes" className={ui.button}>
          Keep browsing
        </Link>
      </p>
    </div>
  );
}
