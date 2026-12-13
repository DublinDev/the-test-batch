import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import type { User } from '../../shared/types';
import { ApiFailure, api } from '../api';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

/** Only ever send people to a page on this site. */
const safeNext = (value: string | null) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/account');

export function LoginPage() {
  usePageTitle('Sign in');
  const { ready, user, setUser, refresh } = useApp();
  const { id, labelFor } = useMarkup();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const justSignedIn = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (ready && user && !justSignedIn.current) return <Navigate to={next} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const problems: Record<string, string> = {};
    if (!email.trim()) problems.email = 'Enter your email address.';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) problems.email = 'Enter an email address in the format name@example.com.';
    if (!password) problems.password = 'Enter your password.';
    setFields(problems);
    if (problems.email) return emailRef.current?.focus();
    if (problems.password) return passwordRef.current?.focus();

    setSubmitting(true);
    try {
      const result = await api<{ user: User }>('/api/auth/login', { method: 'POST', body: { email, password } });
      justSignedIn.current = true;
      setUser(result.user);
      await refresh();
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiFailure) {
        setFields(err.fields);
        setFormError(Object.keys(err.fields).length ? '' : err.message);
      } else {
        setFormError('Something went wrong.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={ui.narrow}>
      <h1>Sign in</h1>
      <form className={`${ui.card} ${styles.panel}`} onSubmit={submit} noValidate>
        {formError && (
          <div className={ui.alert} role="alert">
            <p>{formError}</p>
          </div>
        )}
        <div className={ui.field}>
          <label {...labelFor(id('email'))}>Email address</label>
          <input
            ref={emailRef}
            id={id('email')}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={fields.email ? true : undefined}
            aria-describedby={fields.email ? id('email-error') : undefined}
          />
          {fields.email && (
            <p id={id('email-error')} className={ui.fieldError}>
              {fields.email}
            </p>
          )}
        </div>
        <div className={ui.field}>
          <label {...labelFor(id('password'))}>Password</label>
          <input
            ref={passwordRef}
            id={id('password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={fields.password ? true : undefined}
            aria-describedby={fields.password ? id('password-error') : undefined}
          />
          {fields.password && (
            <p id={id('password-error')} className={ui.fieldError}>
              {fields.password}
            </p>
          )}
        </div>
        <button type="submit" className={ui.button} disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <section className={`${ui.notice} ${styles.accounts}`} aria-labelledby="demo-accounts">
        <h2 id="demo-accounts" style={{ fontSize: '1.1rem' }}>
          Demo accounts
        </h2>
        <p>This is a demo site, so the accounts are public. Never type a real password here.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col">Email</th>
              <th scope="col">Password</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Customer</td>
              <td>
                <code>customer@thetestbatch.com</code>
              </td>
              <td>
                <code>Croissant-123</code>
              </td>
            </tr>
            <tr>
              <td>Admin</td>
              <td>
                <code>admin@thetestbatch.com</code>
              </td>
              <td>
                <code>Sourdough-123</code>
              </td>
            </tr>
            <tr>
              <td>Locked out</td>
              <td>
                <code>locked@thetestbatch.com</code>
              </td>
              <td>
                <code>Brioche-123</code>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
