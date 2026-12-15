import { useState } from 'react';
import { Link } from 'react-router';
import type { BakeSummary, Basket } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './BakeCard.module.css';

export const DIETARY_LABELS: Record<string, string> = {
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  'gluten-free': 'Gluten free',
  'nut-free': 'Nut free',
};

/** Every card has the same "Add to basket" button. Telling them apart is the test author's job. */
export function BakeCard({ bake }: { bake: BakeSummary }) {
  const { sandbox, setBasket, showToast } = useApp();
  const shifted = sandbox.switches['shifted-button'];
  const { testId } = useMarkup();
  const [adding, setAdding] = useState(false);

  async function add() {
    setAdding(true);
    try {
      setBasket(await api<Basket>('/api/basket/items', { method: 'POST', body: { bakeId: bake.id, quantity: 1 } }));
      showToast(`${bake.name} added to your basket.`);
    } catch (err) {
      showToast(err instanceof ApiFailure ? `Could not add ${bake.name}. ${err.message}` : 'Something went wrong.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className={`${ui.card} ${styles.card}`} {...testId('bake-card')}>
      <img className={styles.image} src={bake.image} alt="" width={400} height={300} />
      <div className={styles.body}>
        <h3>
          <Link to={`/bakes/${bake.slug}`}>{bake.name}</Link>
        </h3>
        <p className={styles.summary}>{bake.summary}</p>
        <ul className={ui.tags} aria-label="Dietary information">
          {bake.dietary.map((tag) => (
            <li key={tag} className={ui.tag}>
              {DIETARY_LABELS[tag]}
            </li>
          ))}
        </ul>
        <div className={styles.footer}>
          <span className={ui.price} {...testId('bake-price')}>
            {formatPrice(bake.priceCents)}
          </span>
          <button
            type="button"
            className={`${ui.button} ${ui.buttonOutline} ${shifted ? ui.shifted : ''}`}
            onClick={add}
            disabled={adding}
          >
            Add to basket
          </button>
        </div>
      </div>
    </article>
  );
}

export function BakeCardSkeleton() {
  return (
    <div className={`${ui.card} ${styles.card}`} aria-hidden="true">
      <div className={`${ui.skeleton} ${styles.skeletonImage}`} />
      <div className={styles.body}>
        <div className={`${ui.skeleton} ${styles.skeletonLine}`} style={{ width: '60%', height: '1.4rem' }} />
        <div className={`${ui.skeleton} ${styles.skeletonLine}`} />
        <div className={`${ui.skeleton} ${styles.skeletonLine}`} style={{ width: '80%' }} />
        <div className={`${ui.skeleton} ${styles.skeletonLine}`} style={{ width: '40%', height: '2.4rem', marginTop: '0.6rem' }} />
      </div>
    </div>
  );
}

export { styles as bakeGridStyles };
