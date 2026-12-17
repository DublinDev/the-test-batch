import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router';
import type { Bake, Basket, StockLevel } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { DIETARY_LABELS } from '../components/BakeCard';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const ALL_ALLERGENS = [
  { id: 'gluten', name: 'Gluten' },
  { id: 'milk', name: 'Milk' },
  { id: 'eggs', name: 'Eggs' },
  { id: 'nuts', name: 'Nuts' },
  { id: 'soya', name: 'Soya' },
  { id: 'sesame', name: 'Sesame' },
];

const TABS = ['Description', 'Allergens', 'Reviews'] as const;
type Tab = (typeof TABS)[number];

/** What the stock line can say. "unknown" is a failed check: the page still works, it just cannot promise anything. */
type Stock = { state: 'checking' } | { state: 'unknown' } | { state: 'in-stock' | 'low' | 'out'; available: number };

const LOW_STOCK = 5;

function readStock(level: StockLevel): Stock {
  const available = level?.available;
  // An answer that is not a sensible number is treated like no answer at all.
  if (typeof available !== 'number' || !Number.isInteger(available) || available < 0) return { state: 'unknown' };
  return { state: available === 0 ? 'out' : available <= LOW_STOCK ? 'low' : 'in-stock', available };
}

const stockText = (stock: Stock) =>
  stock.state === 'checking'
    ? 'Checking stock…'
    : stock.state === 'unknown'
      ? 'We could not check the stock just now.'
      : stock.state === 'out'
        ? 'Out of stock'
        : stock.state === 'low'
          ? `Only ${stock.available} left`
          : 'In stock';

const stars = (rating: number) => '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));

export function BakeDetailPage() {
  const { slug } = useParams();
  const { sandbox, setBasket, showToast, liveVersion } = useApp();
  const shifted = sandbox.switches['shifted-button'];
  const { id, testId, labelFor, ariaLabel } = useMarkup();
  const [bake, setBake] = useState<Bake | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [optionId, setOptionId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<Tab>('Description');
  const [stock, setStock] = useState<Stock>({ state: 'checking' });
  const [stockCheck, setStockCheck] = useState(0);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  // The sticky bar shows once the shopper has scrolled past the main "Add to basket" button.
  const mainButton = useRef<HTMLButtonElement | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  usePageTitle(bake?.name ?? 'Bake');

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setTab('Description');
    setQuantity(1);
    api<Bake>(`/api/bakes/${slug}`, { signal: controller.signal })
      .then((result) => {
        setBake(result);
        setOptionId(result.options[0].id);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setStatus(err instanceof ApiFailure && err.status === 404 ? 'missing' : 'error');
      });
    return () => controller.abort();
  }, [slug]);

  // Stock is a separate call from the bake. The page does not wait for it, and it carries on if the call fails.
  useEffect(() => {
    const controller = new AbortController();
    setStock({ state: 'checking' });
    api<StockLevel>(`/api/stock/${slug}`, { signal: controller.signal })
      .then((level) => setStock(readStock(level)))
      .catch((err) => {
        if (err.name !== 'AbortError') setStock({ state: 'unknown' });
      });
    return () => controller.abort();
  }, [slug, stockCheck, liveVersion]);

  useEffect(() => {
    const button = mainButton.current;
    if (status !== 'ready' || !button) return;
    // Once the main button has scrolled into the top third of the screen, the shopper is reading further down.
    const update = () => setShowStickyBar(button.getBoundingClientRect().bottom < window.innerHeight * 0.35);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [status]);

  if (status === 'loading') {
    return (
      <div className={styles.detail} aria-busy="true" aria-label="Loading bake">
        <div className={ui.skeleton} style={{ aspectRatio: '4 / 3', borderRadius: 20 }} />
        <div>
          <div className={ui.skeleton} style={{ height: '2.6rem', width: '70%', marginBottom: '1rem' }} />
          <div className={ui.skeleton} style={{ height: '1rem', marginBottom: '0.6rem' }} />
          <div className={ui.skeleton} style={{ height: '1rem', width: '85%' }} />
        </div>
      </div>
    );
  }

  if (status === 'missing' || status === 'error' || !bake) {
    return (
      <div className={ui.narrow}>
        <h1>{status === 'missing' ? 'We do not bake that one' : 'This bake could not be loaded'}</h1>
        <p>{status === 'missing' ? 'The bake you are looking for is not on our shelves.' : 'Something went wrong on our side. Try again in a moment.'}</p>
        <Link to="/bakes" className={ui.button}>
          Back to all bakes
        </Link>
      </div>
    );
  }

  const option = bake.options.find((o) => o.id === optionId) ?? bake.options[0];
  const soldOut = stock.state === 'out';
  const clamp = (value: number) => Math.min(99, Math.max(1, Math.round(value) || 1));

  async function add() {
    setAdding(true);
    try {
      setBasket(await api<Basket>('/api/basket/items', { method: 'POST', body: { bakeId: bake!.id, optionId: option.id, quantity } }));
      showToast(`${quantity} × ${bake!.name} (${option.label}) added to your basket.`);
    } catch (err) {
      showToast(err instanceof ApiFailure ? `Could not add to basket. ${err.message}` : 'Something went wrong.');
    } finally {
      setAdding(false);
    }
  }

  function onTabKey(event: KeyboardEvent) {
    const index = TABS.indexOf(tab);
    const next =
      event.key === 'ArrowRight' ? TABS[(index + 1) % TABS.length] : event.key === 'ArrowLeft' ? TABS[(index + TABS.length - 1) % TABS.length] : null;
    if (!next) return;
    event.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <>
      <nav aria-label="Breadcrumb">
        <p>
          <Link to="/bakes">All bakes</Link> / {bake.name}
        </p>
      </nav>

      <div className={styles.detail}>
        <img src={bake.image} alt={`Illustration of ${bake.name}`} width={400} height={300} />
        <div>
          <h1>{bake.name}</h1>
          <p className={ui.muted}>
            <span className={styles.stars} aria-hidden="true">
              {stars(bake.rating)}
            </span>{' '}
            Rated {bake.rating} out of 5
          </p>
          <p>{bake.summary}</p>
          <ul className={ui.tags} aria-label="Dietary information">
            {bake.dietary.map((tag) => (
              <li key={tag} className={ui.tag}>
                {DIETARY_LABELS[tag]}
              </li>
            ))}
          </ul>

          <div className={styles.buyRow}>
            <div>
              <label {...labelFor(id('option'))}>Size</label>
              <select id={id('option')} value={option.id} onChange={(event) => setOptionId(event.target.value)}>
                {bake.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label {...labelFor(id('quantity'))}>Quantity</label>
              <div className={styles.stepper}>
                <button type="button" {...ariaLabel('Decrease quantity')} disabled={quantity <= 1} onClick={() => setQuantity((q) => clamp(q - 1))}>
                  −
                </button>
                <input
                  id={id('quantity')}
                  type="text"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(event) => setQuantity(clamp(Number(event.target.value.replace(/\D/g, ''))))}
                />
                <button type="button" {...ariaLabel('Increase quantity')} disabled={quantity >= 99} onClick={() => setQuantity((q) => clamp(q + 1))}>
                  +
                </button>
              </div>
            </div>
          </div>

          <p className={`${ui.price} ${styles.detailPrice}`} {...testId('detail-price')}>
            {formatPrice(option.priceCents * quantity)}
          </p>
          <div className={styles.stock}>
            <p role="status" className={styles.stockStatus} data-state={stock.state} {...testId('stock-status')}>
              {stockText(stock)}
            </p>
            {stock.state === 'unknown' && (
              <button type="button" className={styles.stockRetry} onClick={() => setStockCheck((n) => n + 1)}>
                Check again
              </button>
            )}
          </div>
          <button
            ref={mainButton}
            type="button"
            className={`${ui.button} ${shifted ? ui.shifted : ''}`}
            onClick={add}
            disabled={adding || soldOut}
            {...testId('add-to-basket')}
          >
            Add to basket
          </button>
        </div>
      </div>

      {/*
        A second "Add to basket" button, with the same test id, for shoppers who have scrolled past the first.
        It is always in the DOM and hidden until it is needed, so getByTestId('add-to-basket') finds two elements.
      */}
      <div className={styles.stickyBar} hidden={!showStickyBar} aria-label="Quick add" role="region">
        <span className={styles.stickyName}>{bake.name}</span>
        <span className={ui.price}>{formatPrice(option.priceCents * quantity)}</span>
        <button type="button" className={ui.button} onClick={add} disabled={adding || soldOut} {...testId('add-to-basket')}>
          Add to basket
        </button>
      </div>

      {/* All three panels are always in the DOM. Only the selected one is visible. */}
      <div className={styles.tabList} role="tablist" aria-label="Bake details">
        {TABS.map((name) => (
          <button
            key={name}
            ref={(element) => {
              tabRefs.current[name] = element;
            }}
            type="button"
            role="tab"
            id={id(`tab-${name.toLowerCase()}`)}
            className={styles.tab}
            aria-selected={tab === name}
            aria-controls={id(`panel-${name.toLowerCase()}`)}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={onTabKey}
          >
            {name === 'Reviews' ? `Reviews (${bake.reviews.length})` : name}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={id('panel-description')} aria-labelledby={id('tab-description')} className={styles.tabPanel} hidden={tab !== 'Description'} tabIndex={0}>
        <p>{bake.description}</p>
        <p className={ui.muted}>Collect from the counter between 7am and 6pm.</p>
      </div>

      <div role="tabpanel" id={id('panel-allergens')} aria-labelledby={id('tab-allergens')} className={styles.tabPanel} hidden={tab !== 'Allergens'} tabIndex={0}>
        <table>
          <caption className="visually-hidden">Allergens in {bake.name}</caption>
          <thead>
            <tr>
              <th scope="col">Allergen</th>
              <th scope="col">Contains</th>
            </tr>
          </thead>
          <tbody>
            {ALL_ALLERGENS.map((allergen) => (
              <tr key={allergen.id}>
                <th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '1rem', color: 'inherit' }}>
                  {allergen.name}
                </th>
                <td>{(bake.allergens as string[]).includes(allergen.id) ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={ui.muted} style={{ marginTop: '1rem' }}>
          Everything is made in a kitchen that handles nuts, gluten and sesame.
        </p>
      </div>

      <div role="tabpanel" id={id('panel-reviews')} aria-labelledby={id('tab-reviews')} className={styles.tabPanel} hidden={tab !== 'Reviews'} tabIndex={0}>
        <ul className={styles.reviews}>
          {bake.reviews.map((review) => (
            <li key={review.author} className={ui.card}>
              <strong>{review.author}</strong>{' '}
              <span className={styles.stars} aria-label={`${review.rating} out of 5 stars`}>
                {stars(review.rating)}
              </span>
              <p>{review.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
