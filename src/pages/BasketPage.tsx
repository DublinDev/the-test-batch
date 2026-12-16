import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Basket, BasketLine } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

function Row({ line, onError }: { line: BasketLine; onError: (message: string) => void }) {
  const { setBasket, showToast } = useApp();
  const { testId, labelFor } = useMarkup();
  const [text, setText] = useState(String(line.quantity));
  const [busy, setBusy] = useState(false);
  useEffect(() => setText(String(line.quantity)), [line.quantity]);

  async function run(action: () => Promise<Basket>, done?: string) {
    setBusy(true);
    try {
      setBasket(await action());
      if (done) showToast(done);
    } catch (err) {
      onError(err instanceof ApiFailure ? err.message : 'Something went wrong.');
      setText(String(line.quantity));
    } finally {
      setBusy(false);
    }
  }

  function commitQuantity() {
    const quantity = Number(text);
    if (quantity === line.quantity) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      onError('Quantity must be a whole number from 1 to 99.');
      setText(String(line.quantity));
      return;
    }
    void run(() => api<Basket>(`/api/basket/items/${line.id}`, { method: 'PATCH', body: { quantity } }));
  }

  return (
    <tr {...testId('basket-row')}>
      <td>
        <div className={styles.basketProduct}>
          <img src={line.image} alt="" width={72} height={54} />
          <div>
            <Link to={`/bakes/${line.slug}`}>{line.name}</Link>
            <br />
            <span className={ui.muted}>{line.optionLabel}</span>
          </div>
        </div>
      </td>
      <td>{formatPrice(line.unitPriceCents)}</td>
      <td>
        <label className="visually-hidden" {...labelFor(`quantity-${line.id}`)}>
          Quantity
        </label>
        <input
          id={`quantity-${line.id}`}
          className={styles.quantityInput}
          type="number"
          min={1}
          max={99}
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          onBlur={commitQuantity}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </td>
      <td {...testId('line-total')}>{formatPrice(line.lineTotalCents)}</td>
      <td>
        <button
          type="button"
          className={ui.buttonQuiet}
          disabled={busy}
          onClick={() => run(() => api<Basket>(`/api/basket/items/${line.id}`, { method: 'DELETE' }), `${line.name} removed from your basket.`)}
        >
          Remove
        </button>
      </td>
    </tr>
  );
}

export function BasketPage() {
  usePageTitle('Your basket');
  const { ready, basket, setBasket, liveVersion } = useApp();
  const { testId } = useMarkup();
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api<Basket>('/api/basket')
      .then(setBasket)
      .catch((err) => setError(err instanceof ApiFailure ? `We could not load your basket. ${err.message}` : 'Something went wrong.'));
  }, [setBasket, liveVersion]);

  return (
    <>
      <div className={ui.pageHeader}>
        <h1>Your basket</h1>
      </div>

      {error && (
        <div className={ui.alert} role="alert">
          <p>{error}</p>
        </div>
      )}

      {!ready ? (
        <p role="status">Loading your basket...</p>
      ) : basket.items.length === 0 ? (
        <div className={`${ui.card} ${styles.empty}`}>
          <h2>Your basket is empty</h2>
          <p className={ui.muted}>Nothing in here yet. The croissants are a good place to start.</p>
          <Link to="/bakes" className={ui.button}>
            Browse the bakes
          </Link>
        </div>
      ) : (
        <>
          <div className={`${ui.card} ${styles.panel}`}>
            <table className={styles.basketTable}>
              <caption className="visually-hidden">Items in your basket</caption>
              <thead>
                <tr>
                  <th scope="col">Bake</th>
                  <th scope="col">Price</th>
                  <th scope="col">Quantity</th>
                  <th scope="col">Total</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {basket.items.map((line) => (
                  <Row key={line.id} line={line} onError={setError} />
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.basketSummary}>
            <button
              type="button"
              className={ui.buttonQuiet}
              onClick={() =>
                api<Basket>('/api/basket', { method: 'DELETE' })
                  .then(setBasket)
                  .catch((err) => setError(err.message))
              }
            >
              Empty basket
            </button>
            <p className={styles.basketTotal} style={{ margin: 0 }}>
              Total
              <strong {...testId('basket-total')}>{formatPrice(basket.totalCents)}</strong>
            </p>
            <Link to="/checkout" className={ui.button}>
              Go to checkout
            </Link>
          </div>
        </>
      )}
    </>
  );
}
