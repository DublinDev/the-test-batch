import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { BakeListResponse, BakeSummary } from '../../shared/types';
import { api } from '../api';
import { BakeCard, BakeCardSkeleton, bakeGridStyles } from '../components/BakeCard';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function HomePage() {
  usePageTitle('Fresh bakes, ready to test');
  const [featured, setFeatured] = useState<BakeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<BakeListResponse>('/api/bakes?featured=true&pageSize=3', { signal: controller.signal })
      .then((data) => setFeatured(data.items))
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div>
          <h1 id="hero-title">Baked this morning. Tested all day.</h1>
          <p className={styles.heroLead}>
            Croissants, sourdough and celebration cakes from a bakery that exists to be tested. Order online and collect
            from the counter.
          </p>
          <div className={styles.heroActions}>
            <Link to="/bakes" className={ui.button}>
              Browse all bakes
            </Link>
            <Link to="/bakes?category=cakes" className={ui.buttonSecondary}>
              Celebration cakes
            </Link>
          </div>
        </div>
        <img src="/images/butter-croissant.svg" alt="" width={400} height={300} />
      </section>

      <section aria-labelledby="featured-title">
        <div className={styles.sectionHeader}>
          <h2 id="featured-title">Featured bakes</h2>
          <Link to="/bakes">See all bakes</Link>
        </div>
        {failed ? (
          <div className={ui.alert} role="alert">
            <p>We could not load the featured bakes.</p>
          </div>
        ) : (
          <ul className={bakeGridStyles.grid} aria-busy={featured === null}>
            {featured === null
              ? [1, 2, 3].map((n) => (
                  <li key={n}>
                    <BakeCardSkeleton />
                  </li>
                ))
              : featured.map((bake) => (
                  <li key={bake.id}>
                    <BakeCard bake={bake} />
                  </li>
                ))}
          </ul>
        )}
      </section>
    </>
  );
}
