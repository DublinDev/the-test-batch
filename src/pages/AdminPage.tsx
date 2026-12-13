import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';
import type { BakeSummary } from '../../shared/types';
import { api, formatPrice } from '../api';
import { useApp } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function AdminPage() {
  usePageTitle('Admin');
  const { ready, user } = useApp();
  const [bakes, setBakes] = useState<BakeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    api<{ items: BakeSummary[] }>('/api/admin/bakes')
      .then((data) => setBakes(data.items))
      .catch(() => setFailed(true));
  }, [isAdmin]);

  if (!ready) return <p role="status">Loading...</p>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (!isAdmin) {
    return (
      <div className={ui.narrow}>
        <h1>Staff only</h1>
        <div className={ui.alert} role="alert">
          <p>Only bakery staff can see this page. You are signed in as {user.email}.</p>
        </div>
        <Link to="/" className={ui.button}>
          Back to the shop
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className={ui.pageHeader}>
        <h1>Admin: bakes</h1>
        <p className={ui.muted}>Editing, orders and CSV import arrive with the checkout.</p>
      </div>
      {failed && (
        <div className={ui.alert} role="alert">
          <p>We could not load the bakes.</p>
        </div>
      )}
      <div className={`${ui.card} ${styles.panel}`}>
        <table aria-busy={bakes === null && !failed}>
          <caption className="visually-hidden">All bakes</caption>
          <thead>
            <tr>
              <th scope="col">Id</th>
              <th scope="col">Name</th>
              <th scope="col">Category</th>
              <th scope="col">From</th>
              <th scope="col">Rating</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(bakes ?? []).map((bake) => (
              <tr key={bake.id}>
                <td>{bake.id}</td>
                <td>{bake.name}</td>
                <td style={{ textTransform: 'capitalize' }}>{bake.category}</td>
                <td>{formatPrice(bake.priceCents)}</td>
                <td>{bake.rating}</td>
                <td>
                  <Link to={`/bakes/${bake.slug}`}>View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
