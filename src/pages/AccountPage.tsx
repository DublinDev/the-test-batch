import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import type { Order } from '../../shared/types';
import { api, formatPrice } from '../api';
import { STATUS_LABELS, formatDay } from './OrderPage';
import { useApp } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function AccountPage() {
  usePageTitle('Your account');
  const { ready, user, refresh, showToast } = useApp();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const signedIn = Boolean(user);

  useEffect(() => {
    if (!signedIn) return;
    api<{ items: Order[] }>('/api/orders')
      .then((data) => setOrders(data.items))
      .catch(() => setOrders([]));
  }, [signedIn]);

  if (!ready) return <p role="status">Loading your account...</p>;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    navigate('/');
    await refresh();
    showToast('You have signed out.');
  }

  return (
    <div className={styles.checkout}>
      <h1>Your account</h1>
      <div className={`${ui.card} ${styles.panel}`}>
        <h2>Welcome back, {user.name.split(' ')[0]}</h2>
        <dl>
          <dt className={ui.muted}>Name</dt>
          <dd>{user.name}</dd>
          <dt className={ui.muted}>Email</dt>
          <dd>{user.email}</dd>
          <dt className={ui.muted}>Account type</dt>
          <dd>{user.role === 'admin' ? 'Bakery staff' : 'Customer'}</dd>
        </dl>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className={ui.buttonSecondary} onClick={signOut}>
            Sign out
          </button>
          {user.role === 'admin' && (
            <Link to="/admin" className={ui.button}>
              Open the admin area
            </Link>
          )}
        </div>
      </div>

      <section aria-labelledby="orders-title" style={{ marginTop: '2rem' }}>
        <h2 id="orders-title">Your orders</h2>
        {orders === null ? (
          <p role="status">Loading your orders...</p>
        ) : orders.length === 0 ? (
          <p className={ui.muted}>You have not placed any orders yet.</p>
        ) : (
          <div className={`${ui.card} ${styles.panel}`}>
            <table>
              <caption className="visually-hidden">Your orders</caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Collection</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '1rem', color: 'inherit' }}>
                      {order.number}
                    </th>
                    <td>
                      {formatDay(order.date)}, {order.time}
                    </td>
                    <td>{formatPrice(order.totalCents)}</td>
                    <td>{STATUS_LABELS[order.status]}</td>
                    <td>
                      <Link to={`/orders/${order.number}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
