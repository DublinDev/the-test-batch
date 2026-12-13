import { Link, Navigate, useNavigate } from 'react-router';
import { api } from '../api';
import { useApp } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

export function AccountPage() {
  usePageTitle('Your account');
  const { ready, user, refresh, showToast } = useApp();
  const navigate = useNavigate();

  if (!ready) return <p role="status">Loading your account...</p>;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    navigate('/');
    await refresh();
    showToast('You have signed out.');
  }

  return (
    <div className={ui.narrow}>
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
        <p className={ui.muted}>Your orders will appear here once the checkout opens.</p>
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
    </div>
  );
}
