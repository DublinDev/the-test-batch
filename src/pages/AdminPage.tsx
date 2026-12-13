import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';
import type { BakeSummary, Order, OrderStatus } from '../../shared/types';
import { ApiFailure, api, formatPrice } from '../api';
import { STATUS_LABELS, formatDay } from './OrderPage';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function AdminPage() {
  usePageTitle('Admin');
  const { ready, user, showToast } = useApp();
  const { labelFor } = useMarkup();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [bakes, setBakes] = useState<BakeSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    api<{ items: BakeSummary[] }>('/api/admin/bakes')
      .then((data) => setBakes(data.items))
      .catch(() => setFailed(true));
    api<{ items: Order[] }>('/api/admin/orders')
      .then((data) => setOrders(data.items))
      .catch(() => setFailed(true));
  }, [isAdmin]);

  async function setStatus(order: Order, status: OrderStatus) {
    try {
      const updated = await api<Order>(`/api/admin/orders/${order.number}`, { method: 'PATCH', body: { status } });
      setOrders((list) => (list ?? []).map((o) => (o.id === updated.id ? updated : o)));
      showToast(`Order ${updated.number} is now ${STATUS_LABELS[updated.status].toLowerCase()}.`);
    } catch (err) {
      showToast(err instanceof ApiFailure ? err.message : 'Something went wrong.');
    }
  }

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
        <h1>Admin</h1>
        <p className={ui.muted}>Orders placed in this sandbox, and the bakes on sale.</p>
      </div>
      {failed && (
        <div className={ui.alert} role="alert">
          <p>We could not load the bakes.</p>
        </div>
      )}
      <section aria-labelledby="admin-orders">
        <h2 id="admin-orders">Orders</h2>
        {orders !== null && orders.length === 0 ? (
          <p className={ui.muted}>No orders have been placed yet.</p>
        ) : (
          <div className={`${ui.card} ${styles.panel}`}>
            <table aria-busy={orders === null && !failed}>
              <caption className="visually-hidden">Orders</caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Collection</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(orders ?? []).map((order) => (
                  <tr key={order.id}>
                    <th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '1rem', color: 'inherit' }}>
                      {order.number}
                    </th>
                    <td>{order.name}</td>
                    <td>
                      {order.shopName}, {formatDay(order.date)}, {order.time}
                    </td>
                    <td>{formatPrice(order.totalCents)}</td>
                    <td>
                      <label className="visually-hidden" {...labelFor(`status-${order.id}`)}>
                        Status
                      </label>
                      <select
                        id={`status-${order.id}`}
                        className={styles.statusSelect}
                        value={order.status}
                        onChange={(event) => setStatus(order, event.target.value as OrderStatus)}
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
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

      <h2 id="admin-bakes" style={{ marginTop: '2rem' }}>
        Bakes
      </h2>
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
