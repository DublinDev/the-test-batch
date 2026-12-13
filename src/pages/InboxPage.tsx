import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Email } from '../../shared/types';
import { ApiFailure, api } from '../api';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const formatTime = (iso: string) => new Intl.DateTimeFormat('en-IE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** The site never sends real email. Everything it would have sent is delivered here, inside your sandbox. */
export function InboxPage() {
  usePageTitle('Inbox');
  const [emails, setEmails] = useState<Email[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api<{ items: Email[] }>('/api/inbox')
      .then((data) => setEmails(data.items))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  return (
    <>
      <div className={ui.pageHeader}>
        <h1>Inbox</h1>
        <p className={ui.muted}>
          The Test Batch never sends real email. Every message it would have sent lands here instead, and only you can see it.
        </p>
      </div>
      {failed && (
        <div className={ui.alert} role="alert">
          <p>We could not load the inbox.</p>
        </div>
      )}
      <p>
        <button type="button" className={ui.buttonSecondary} onClick={load}>
          Check for new mail
        </button>
      </p>
      {emails !== null && emails.length === 0 ? (
        <div className={`${ui.card} ${styles.empty}`}>
          <h2>No messages yet</h2>
          <p className={ui.muted}>Place an order and the confirmation will arrive here.</p>
        </div>
      ) : (
        <div className={`${ui.card} ${styles.panel}`}>
          <table aria-busy={emails === null}>
            <caption className="visually-hidden">Messages</caption>
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col">To</th>
                <th scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {(emails ?? []).map((email) => (
                <tr key={email.id}>
                  <td>
                    <Link to={`/inbox/${email.id}`}>{email.subject}</Link>
                  </td>
                  <td>{email.to}</td>
                  <td>{formatTime(email.sentAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function InboxMessagePage() {
  const { id } = useParams();
  const [email, setEmail] = useState<Email | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  usePageTitle(email?.subject ?? 'Message');

  useEffect(() => {
    api<Email>(`/api/inbox/${id}`)
      .then((result) => {
        setEmail(result);
        setStatus('ready');
      })
      .catch((err) => setStatus(err instanceof ApiFailure && err.status === 404 ? 'missing' : 'error'));
  }, [id]);

  if (status === 'loading') return <p role="status">Loading the message...</p>;
  if (status !== 'ready' || !email) {
    return (
      <div className={ui.narrow}>
        <h1>{status === 'missing' ? 'That message is not in your inbox' : 'This message could not be loaded'}</h1>
        <Link to="/inbox" className={ui.button}>
          Back to the inbox
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.checkout}>
      <p>
        <Link to="/inbox">Back to the inbox</Link>
      </p>
      <article className={`${ui.card} ${styles.panel}`}>
        <h1 style={{ fontSize: '1.7rem' }}>{email.subject}</h1>
        <dl className={styles.facts}>
          <dt>From</dt>
          <dd>The Test Batch &lt;hello@thetestbatch.com&gt;</dd>
          <dt>To</dt>
          <dd>{email.to}</dd>
          <dt>Received</dt>
          <dd>{formatTime(email.sentAt)}</dd>
        </dl>
        <pre className={styles.emailBody}>{email.body}</pre>
      </article>
    </div>
  );
}
