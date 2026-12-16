import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { BakeListResponse } from '../../shared/types';
import { ApiFailure, api } from '../api';
import { BakeCard, BakeCardSkeleton, DIETARY_LABELS, bakeGridStyles } from '../components/BakeCard';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const CATEGORIES = [
  { id: '', name: 'All bakes' },
  { id: 'pastries', name: 'Pastries' },
  { id: 'bread', name: 'Bread' },
  { id: 'cakes', name: 'Cakes' },
  { id: 'biscuits', name: 'Biscuits' },
];

const SORTS = [
  { id: 'featured', name: 'Featured' },
  { id: 'price-asc', name: 'Price: low to high' },
  { id: 'price-desc', name: 'Price: high to low' },
  { id: 'name', name: 'Name: A to Z' },
  { id: 'rating', name: 'Top rated' },
];

const SEARCH_DEBOUNCE_MS = 300;

export function BakesPage() {
  usePageTitle('All bakes');
  const { sandbox, switchesReady, liveVersion } = useApp();
  const { id, testId, labelFor } = useMarkup();
  const outOfOrder = sandbox.switches['search-out-of-order'];

  // The URL is the source of truth for filters, so every state of this page can be linked to.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const urlCategory = params.get('category') ?? '';
  const urlDietary = params.get('dietary') ?? '';
  const sort = params.get('sort') ?? 'featured';
  const page = Number(params.get('page')) || 1;

  // The controls keep their own copy of the filters. The router applies URL changes a moment later,
  // and without this a ticked checkbox would briefly untick itself.
  const [searchText, setSearchText] = useState(query);
  const [category, setCategoryState] = useState(urlCategory);
  const [dietary, setDietaryState] = useState(() => urlDietary.split(',').filter(Boolean));
  useEffect(() => setCategoryState(urlCategory), [urlCategory]);
  useEffect(() => setDietaryState(urlDietary.split(',').filter(Boolean)), [urlDietary]);
  const [data, setData] = useState<BakeListResponse | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const latestRequest = useRef(0);

  function update(changes: Record<string, string>, keepPage = false) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!keepPage) next.delete('page');
      return next;
    });
  }

  // Keep the box in step when the URL changes from outside, for example "Clear filters".
  useEffect(() => setSearchText(query), [query]);

  // Wait until the visitor pauses typing before searching.
  useEffect(() => {
    if (searchText.trim() === query) return;
    const timer = window.setTimeout(() => update({ q: searchText.trim() }), outOfOrder ? 50 : SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const queryString = params.toString();
  useEffect(() => {
    // Several switches change how this page behaves, so it waits until it knows which are on.
    if (!switchesReady) return;
    const requestNumber = ++latestRequest.current;
    setStatus('loading');
    api<BakeListResponse>(`/api/bakes?${queryString}`)
      .then((result) => {
        // A slow answer to an old search must not replace a newer one.
        // The "search-out-of-order" switch removes this guard, so the last response to arrive wins.
        if (!outOfOrder && requestNumber !== latestRequest.current) return;
        setData(result);
        setStatus('ready');
      })
      .catch((err) => {
        if (requestNumber !== latestRequest.current) return;
        setErrorMessage(err instanceof ApiFailure ? err.message : 'Something went wrong.');
        setStatus('error');
      });
  }, [queryString, attempt, outOfOrder, switchesReady, liveVersion]);

  const filtersActive = Boolean(query || category || dietary.length);

  return (
    <>
      <div className={ui.pageHeader}>
        <h1>All bakes</h1>
        <p className={ui.muted}>Baked fresh every morning. Order by 4pm to collect tomorrow.</p>
      </div>

      <div className={styles.listing}>
        <form className={`${ui.card} ${styles.filters}`} role="search" aria-label="Filter bakes" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label {...labelFor(id('search'))}>Search bakes</label>
            <input
              id={id('search')}
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Croissant, sourdough..."
              autoComplete="off"
              {...testId('search-input')}
            />
          </div>

          <fieldset>
            <legend>Category</legend>
            {CATEGORIES.map((option) => (
              <div key={option.id} className={styles.option}>
                <input
                  type="radio"
                  name="category"
                  id={id(`category-${option.id || 'all'}`)}
                  checked={category === option.id}
                  onChange={() => {
                    setCategoryState(option.id);
                    update({ category: option.id });
                  }}
                />
                <label {...labelFor(id(`category-${option.id || 'all'}`))}>{option.name}</label>
              </div>
            ))}
          </fieldset>

          <fieldset>
            <legend>Dietary</legend>
            {Object.entries(DIETARY_LABELS).map(([tag, label]) => (
              <div key={tag} className={styles.option}>
                <input
                  type="checkbox"
                  id={id(`dietary-${tag}`)}
                  checked={dietary.includes(tag)}
                  onChange={(event) => {
                    const next = event.target.checked ? [...dietary, tag] : dietary.filter((t) => t !== tag);
                    setDietaryState(next);
                    update({ dietary: next.join(',') });
                  }}
                />
                <label {...labelFor(id(`dietary-${tag}`))}>{label}</label>
              </div>
            ))}
          </fieldset>

          {filtersActive && (
            <button
              type="button"
              className={ui.buttonSecondary}
              onClick={() => {
                setSearchText('');
                update({ q: '', category: '', dietary: '' });
              }}
            >
              Clear filters
            </button>
          )}
        </form>

        <section aria-label="Results" aria-busy={status === 'loading'}>
          <div className={styles.toolbar}>
            <p role="status" {...testId('result-count')}>
              {status === 'loading' && 'Loading bakes...'}
              {status === 'ready' && data && (data.total === 1 ? '1 bake' : `${data.total} bakes`)}
              {status === 'error' && 'Bakes unavailable'}
            </p>
            <div className={styles.sort}>
              <label {...labelFor(id('sort'))}>Sort by</label>
              <select id={id('sort')} value={sort} onChange={(event) => update({ sort: event.target.value === 'featured' ? '' : event.target.value })}>
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {status === 'error' && (
            <div className={ui.alert} role="alert">
              <p>We could not load the bakes. {errorMessage}</p>
              <button type="button" className={ui.buttonSecondary} onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}

          {status === 'loading' && (
            <ul className={bakeGridStyles.grid} {...testId('bake-skeletons')}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <li key={n}>
                  <BakeCardSkeleton />
                </li>
              ))}
            </ul>
          )}

          {status === 'ready' && data && data.items.length === 0 && (
            <div className={`${ui.card} ${styles.empty}`}>
              <h2>No bakes match your search</h2>
              <p className={ui.muted}>Try a different word, or clear the filters to see everything.</p>
            </div>
          )}

          {status === 'ready' && data && data.items.length > 0 && (
            <>
              <ul className={bakeGridStyles.grid} {...testId('bake-list')}>
                {data.items.map((bake) => (
                  <li key={bake.id}>
                    <BakeCard bake={bake} />
                  </li>
                ))}
              </ul>

              {data.pageCount > 1 && (
                <nav className={styles.pagination} aria-label="Pagination">
                  <ul>
                    <li>
                      <button type="button" className={styles.pageButton} disabled={page <= 1} onClick={() => update({ page: String(page - 1) }, true)}>
                        Previous
                      </button>
                    </li>
                    {Array.from({ length: data.pageCount }, (_, index) => index + 1).map((n) => (
                      <li key={n}>
                        <button
                          type="button"
                          className={styles.pageButton}
                          aria-label={`Page ${n}`}
                          aria-current={n === data.page ? 'page' : undefined}
                          onClick={() => update({ page: n === 1 ? '' : String(n) }, true)}
                        >
                          {n}
                        </button>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        className={styles.pageButton}
                        disabled={page >= data.pageCount}
                        onClick={() => update({ page: String(page + 1) }, true)}
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
