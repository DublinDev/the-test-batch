import { useState } from 'react';
import { SWITCH_DEFINITIONS, type SwitchGroup, type SwitchId } from '../../shared/switches';
import type { SandboxState } from '../../shared/types';
import { ApiFailure, api } from '../api';
import { useApp } from '../state';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const GROUPS: SwitchGroup[] = ['Latency', 'Failures', 'Ordering', 'Markup', 'Layout', 'Functional bugs'];

/**
 * The control page deliberately keeps its ids and labels fixed whatever the switches say,
 * so there is always a reliable way to turn things off again.
 */
export function ControlPage() {
  usePageTitle('Control');
  const { ready, sandbox, setSandbox, refresh, showToast } = useApp();
  const [error, setError] = useState('');
  const activeCount = SWITCH_DEFINITIONS.filter((def) => Boolean(sandbox.switches[def.id])).length;

  async function setSwitch(id: SwitchId, value: boolean | number) {
    setError('');
    const before = sandbox;
    // Show the change straight away, then confirm it with the server.
    setSandbox({ ...sandbox, switches: { ...sandbox.switches, [id]: value } });
    try {
      setSandbox(await api<SandboxState>('/api/sandbox/switches', { method: 'PUT', body: { [id]: value } }));
    } catch (err) {
      setSandbox(before);
      setError(err instanceof ApiFailure ? err.message : 'Something went wrong.');
    }
  }

  async function reset() {
    setError('');
    try {
      await api('/api/sandbox', { method: 'DELETE' });
      await refresh();
      showToast('Your sandbox has been reset.');
    } catch (err) {
      setError(err instanceof ApiFailure ? err.message : 'Something went wrong.');
    }
  }

  return (
    <>
      <div className={ui.pageHeader}>
        <h1>Control</h1>
        <p className={ui.muted}>
          Break the bakery on purpose. Every switch is off by default and only affects your own sandbox, so nobody else
          sees what you change here.
        </p>
      </div>

      {error && (
        <div className={ui.alert} role="alert">
          <p>{error}</p>
        </div>
      )}

      <section className={`${ui.card} ${styles.sandboxBar}`} aria-label="Your sandbox">
        <p>
          <strong>Your sandbox:</strong>{' '}
          {sandbox.id ? (
            <code className={styles.code} data-testid="sandbox-id">
              {sandbox.id}
            </code>
          ) : (
            <span data-testid="sandbox-id">none yet. One is created the first time you change something.</span>
          )}
          <br />
          <span className={ui.muted} role="status">
            {!ready ? 'Loading your switches...' : activeCount === 0 ? 'All switches are off.' : activeCount === 1 ? '1 switch is on.' : `${activeCount} switches are on.`}
          </span>
        </p>
        <button type="button" className={ui.buttonSecondary} onClick={reset} disabled={!ready}>
          Reset my sandbox
        </button>
      </section>

      {GROUPS.map((group) => (
        <section key={group} className={`${ui.card} ${styles.switchGroup}`} aria-labelledby={`group-${group}`}>
          <h2 id={`group-${group}`}>{group}</h2>
          {SWITCH_DEFINITIONS.filter((def) => def.group === group).map((def) => (
            <div key={def.id} className={styles.switchRow}>
              <div>
                <label htmlFor={`switch-${def.id}`}>{def.label}</label>{' '}
                <code className={styles.code}>{def.id}</code>
                <p id={`switch-${def.id}-help`}>{def.description}</p>
              </div>
              {def.kind === 'toggle' ? (
                <input
                  id={`switch-${def.id}`}
                  type="checkbox"
                  role="switch"
                  className={styles.toggle}
                  checked={sandbox.switches[def.id] as boolean}
                  disabled={!ready}
                  aria-describedby={`switch-${def.id}-help`}
                  onChange={(event) => setSwitch(def.id, event.target.checked)}
                />
              ) : (
                <select
                  id={`switch-${def.id}`}
                  value={sandbox.switches[def.id] as number}
                  disabled={!ready}
                  aria-describedby={`switch-${def.id}-help`}
                  onChange={(event) => setSwitch(def.id, Number(event.target.value))}
                >
                  {def.choices!.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
