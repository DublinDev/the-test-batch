import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { SWITCH_DEFINITIONS, SWITCH_GROUPS } from '../../shared/switches';
import { useApp, useSwitchControls } from '../state';
import styles from './SwitchPanel.module.css';

export const SWITCH_PANEL_ID = 'switch-panel';

/**
 * The same switches as the /control page, docked to the side of whatever page is open,
 * so a switch can be flipped and its effect watched without leaving the page.
 *
 * It is only in the page while it is open, so a closed panel adds nothing for a locator to trip over.
 * Like the control page, its ids and labels stay fixed whatever the switches say,
 * so there is always a reliable way to turn things off again.
 */
export function SwitchPanel({ onClose }: { onClose: () => void }) {
  const { ready, sandbox } = useApp();
  const { setSwitch, reset, error, activeCount } = useSwitchControls();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <aside id={SWITCH_PANEL_ID} className={styles.panel} aria-labelledby="switch-panel-title" data-testid="switch-panel">
      <div className={styles.head}>
        <h2 id="switch-panel-title" ref={headingRef} tabIndex={-1}>
          Live switches
        </h2>
        <button type="button" className={styles.close} aria-label="Close live switches" onClick={onClose}>
          ×
        </button>
      </div>

      <div className={styles.summary}>
        <p role="status" data-testid="switch-panel-summary">
          {!ready ? 'Loading your switches...' : activeCount === 0 ? 'All switches are off.' : activeCount === 1 ? '1 switch is on.' : `${activeCount} switches are on.`}
        </p>
        <button type="button" className={styles.reset} onClick={reset} disabled={!ready}>
          Reset all
        </button>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.body}>
        {SWITCH_GROUPS.map((group) => (
          <section key={group} aria-labelledby={`panel-group-${group}`}>
            <h3 id={`panel-group-${group}`}>{group}</h3>
            {SWITCH_DEFINITIONS.filter((def) => def.group === group).map((def) => {
              const value = sandbox.switches[def.id];
              return (
                <div key={def.id} className={`${styles.row} ${value ? styles.rowOn : ''}`}>
                  <div className={styles.rowTop}>
                    <label htmlFor={`panel-switch-${def.id}`}>{def.label}</label>
                    {def.kind === 'toggle' ? (
                      <input
                        id={`panel-switch-${def.id}`}
                        type="checkbox"
                        role="switch"
                        className={styles.toggle}
                        checked={value as boolean}
                        disabled={!ready}
                        aria-describedby={`panel-switch-${def.id}-help`}
                        onChange={(event) => setSwitch(def.id, event.target.checked)}
                      />
                    ) : (
                      <select
                        id={`panel-switch-${def.id}`}
                        value={value as number}
                        disabled={!ready}
                        aria-describedby={`panel-switch-${def.id}-help`}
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
                  <p id={`panel-switch-${def.id}-help`}>{def.description}</p>
                </div>
              );
            })}
          </section>
        ))}
      </div>

      <p className={styles.foot}>
        Only your own sandbox changes. <Link to="/control">Open the full Control page</Link>
      </p>
    </aside>
  );
}
