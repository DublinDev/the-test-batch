import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { BakeListResponse, BakeSummary } from '../../shared/types';
import { api } from '../api';
import { useApp } from '../state';
import { BakeCard, BakeCardSkeleton, bakeGridStyles } from '../components/BakeCard';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function HomePage() {
  usePageTitle('Fresh bakes, ready to test');
  const [featured, setFeatured] = useState<BakeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { liveVersion } = useApp();

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    api<BakeListResponse>('/api/bakes?featured=true&pageSize=3', { signal: controller.signal })
      .then((data) => setFeatured(data.items))
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      });
    return () => controller.abort();
  }, [liveVersion]);

  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div>
          <p className={styles.eyebrow}>Fresh from the oven from 7am</p>
          <h1 id="hero-title" className={styles.heroTitle}>
            Baked this morning. <em>Tested all day.</em>
          </h1>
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
        <div className={styles.heroArt}>
          <img src="/images/hero-croissant.svg" alt="" width={400} height={300} />
        </div>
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

      <section className={styles.builtToTest} aria-labelledby="built-title">
        <h2 id="built-title">
          A real shop, <em>built to be tested</em>
        </h2>
        <div>
          <h3>Bug and chaos switches</h3>
          <p>
            Turn on late banners, pop-ups and shifting buttons with the Live switches button at the top of any page.
          </p>
        </div>
        <div>
          <h3>Your own sandbox</h3>
          <p>Every visitor and every test gets a fresh basket, so runs never trip over each other.</p>
        </div>
        <div>
          <h3>Open source</h3>
          <p>Pull the code and run the same shop locally against your own tests.</p>
        </div>
      </section>
    </>
  );
}
