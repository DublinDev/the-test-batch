import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { SWITCH_DEFINITIONS } from '../../shared/switches';
import { profile } from '../content/profile';
import { useApp, useMarkup } from '../state';
import ui from '../styles/ui.module.css';
import styles from './Layout.module.css';
import { SWITCH_PANEL_ID, SwitchPanel } from './SwitchPanel';

/**
 * The same links are rendered twice: once in the desktop navigation and once in the mobile drawer.
 * Only one is visible at a time, but both are always in the DOM. This is deliberate, and common:
 * it is the reason a locator like getByTestId('basket-link') matches two elements.
 */
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { user, basket } = useApp();
  const { testId } = useMarkup();
  const linkClass = ({ isActive }: { isActive: boolean }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`;
  return (
    <ul>
      <li>
        <NavLink to="/bakes" className={linkClass} onClick={onNavigate}>
          Bakes
        </NavLink>
      </li>
      <li>
        <NavLink to="/about" className={linkClass} onClick={onNavigate}>
          About
        </NavLink>
      </li>
      {user?.role === 'admin' && (
        <li>
          <NavLink to="/admin" className={linkClass} onClick={onNavigate}>
            Admin
          </NavLink>
        </li>
      )}
      <li>
        {user ? (
          <NavLink to="/account" className={linkClass} onClick={onNavigate} {...testId('account-link')}>
            Account
          </NavLink>
        ) : (
          <NavLink to="/login" className={linkClass} onClick={onNavigate} {...testId('login-link')}>
            Sign in
          </NavLink>
        )}
      </li>
      <li>
        <NavLink
          to="/basket"
          className={(state) => `${linkClass(state)} ${styles.basketLink}`}
          onClick={onNavigate}
          {...testId('basket-link')}
        >
          Basket
          <span className={styles.count} {...testId('basket-count')}>
            {basket.itemCount}
            <span className="visually-hidden"> {basket.itemCount === 1 ? 'item' : 'items'}</span>
          </span>
        </NavLink>
      </li>
    </ul>
  );
}

/**
 * The site's own tools, kept apart from the shop: a dark strip above the header, like a developer toolbar.
 * It is a landmark of its own, "Test tools", and unlike the shop menu it is in the page only once, on every screen size.
 */
function TestToolbar({ panelOpen, onTogglePanel, panelButtonRef }: { panelOpen: boolean; onTogglePanel: () => void; panelButtonRef: React.RefObject<HTMLButtonElement | null> }) {
  const { sandbox } = useApp();
  const { testId } = useMarkup();
  const activeCount = SWITCH_DEFINITIONS.filter((def) => Boolean(sandbox.switches[def.id])).length;
  const labelId = useId();
  const linkClass = ({ isActive }: { isActive: boolean }) => `${styles.toolLink} ${isActive ? styles.toolLinkActive : ''}`;
  return (
    <div className={styles.toolbar}>
      <nav className={styles.toolbarInner} aria-labelledby={labelId}>
        <span id={labelId} className={styles.toolbarLabel}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 1.5h4M6.6 1.5v4.3l-4 6.8a1.3 1.3 0 0 0 1.1 1.9h8.6a1.3 1.3 0 0 0 1.1-1.9l-4-6.8V1.5M4.2 10.5h7.6" />
          </svg>
          <span className={styles.toolbarLabelText}>Test tools</span>
        </span>
        <ul>
          <li>
            {/* Opens the switches beside the page. A button, not a link, because it goes nowhere. */}
            <button
              ref={panelButtonRef}
              type="button"
              className={`${styles.toolLink} ${styles.toolButton} ${panelOpen ? styles.toolLinkActive : ''}`}
              aria-expanded={panelOpen}
              aria-controls={SWITCH_PANEL_ID}
              data-testid="switch-panel-toggle"
              onClick={onTogglePanel}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
                <path d="M10 2.5v11" />
              </svg>
              Live switches
              {activeCount > 0 && (
                <span className={styles.toolCount}>
                  {activeCount}
                  <span className="visually-hidden"> on</span>
                </span>
              )}
            </button>
          </li>
          <li>
            <NavLink to="/control" className={linkClass}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M2 4.5h7M13 4.5h1M2 11.5h1M7 11.5h7" />
                <circle cx="11" cy="4.5" r="2" />
                <circle cx="5" cy="11.5" r="2" />
              </svg>
              Control
            </NavLink>
          </li>
          <li>
            <a href="https://github.com/DublinDev/the-test-batch" className={styles.toolLink} {...testId('repo-link')}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
              Code on GitHub
            </a>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link to="/" className={styles.logo}>
          <img src="/favicon.svg" alt="" />
          The Test Batch
        </Link>
        <nav className={styles.desktopNav} aria-label="Main">
          <NavLinks />
        </nav>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls={drawerId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Close menu' : 'Menu'}
        </button>
      </div>
      <nav id={drawerId} className={`${styles.drawer} ${open ? styles.drawerOpen : ''}`} aria-label="Mobile">
        <NavLinks onNavigate={() => setOpen(false)} />
      </nav>
    </header>
  );
}

const COOKIE_KEY = 'tb_cookie_choice';

function CookieBanner() {
  const [choice, setChoice] = useState(() => localStorage.getItem(COOKIE_KEY));
  if (choice) return null;
  const choose = (value: string) => {
    localStorage.setItem(COOKIE_KEY, value);
    setChoice(value);
  };
  return (
    <section className={styles.cookieBanner} aria-label="Cookies">
      <div className={styles.cookieInner}>
        <p>
          We use cookies to keep your basket fresh and to remember your choices. You can accept them all or keep only the
          essential ones.
        </p>
        <div className={styles.cookieActions}>
          <button type="button" className={`${ui.buttonSecondary} ${styles.cookieSecondary}`} onClick={() => choose('essential')}>
            Only essential
          </button>
          <button type="button" className={ui.button} onClick={() => choose('all')}>
            Accept all
          </button>
        </div>
      </div>
    </section>
  );
}

function Toasts() {
  const { toasts, dismissToast } = useApp();
  const { ariaLabel } = useMarkup();
  return (
    <div className={styles.toasts} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={styles.toast}>
          <span>{toast.message}</span>
          <button type="button" {...ariaLabel('Dismiss')} onClick={() => dismissToast(toast.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

/** Switch "late-banner": arrives about a second after each page and pushes the content down. */
function LateBanner() {
  const { sandbox } = useApp();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const enabled = sandbox.switches['late-banner'];
  useEffect(() => {
    setVisible(false);
    if (!enabled) return;
    const timer = window.setTimeout(() => setVisible(true), 1200);
    return () => window.clearTimeout(timer);
  }, [enabled, location.pathname]);
  if (!visible) return null;
  return <div className={styles.lateBanner}>Free collection on every order this week. Fresh from the oven from 7am.</div>;
}

/** Switch "newsletter-popup": opens between 1 and 6 seconds after each page and covers everything. */
function NewsletterPopup() {
  const { sandbox, showToast } = useApp();
  const { labelFor, ariaLabel } = useMarkup();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const enabled = sandbox.switches['newsletter-popup'];
  useEffect(() => {
    setOpen(false);
    if (!enabled) return;
    const timer = window.setTimeout(() => setOpen(true), 1000 + Math.random() * 5000);
    return () => window.clearTimeout(timer);
  }, [enabled, location.pathname]);
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className={styles.backdrop}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="newsletter-title">
        <button ref={closeRef} type="button" className={styles.dialogClose} {...ariaLabel('Close')} onClick={() => setOpen(false)}>
          ×
        </button>
        <h2 id="newsletter-title">Get 10% off your first batch</h2>
        <p>Join our newsletter for new bakes and the occasional discount.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
            showToast('Thanks for joining. No email was sent, this is a demo.');
          }}
        >
          <label {...labelFor('newsletter-email')}>Email address</label>
          <div className={styles.dialogForm}>
            <input id="newsletter-email" type="email" required placeholder="you@example.com" />
            <button type="submit" className={ui.button}>
              Join
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.demoStrip}>
        <span>Demo site. No real orders or payments. Never enter a real password.</span>
      </div>
      <div className={styles.footerInner}>
        <p>
          <strong className={styles.footerBrand}>The Test Batch</strong>
          <br />
          <span className={styles.footerMuted}>Nothing here is flaky unless you ask.</span>
        </p>
        <p>
          <Link to="/about">About this site</Link>
          <br />
          {profile && (
            <>
              <Link to="/about-me">Who made this</Link>
              <br />
            </>
          )}
          <Link to="/control">Bug and chaos switches</Link>
          <br />
          <Link to="/inbox">Inbox</Link>
          <br />
          <a href="/api/docs">API reference</a>
        </p>
        <p>
          Want your own copy to test against?
          <br />
          <a href="https://github.com/DublinDev/the-test-batch">Get the code on GitHub</a>
        </p>
      </div>
    </footer>
  );
}

const PANEL_KEY = 'tb_switch_panel';

export function Layout() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // The panel stays open from page to page, and through a reload, until it is closed.
  const [panelOpen, setPanelOpen] = useState(() => sessionStorage.getItem(PANEL_KEY) === 'open');
  const panelButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (panelOpen) sessionStorage.setItem(PANEL_KEY, 'open');
    else sessionStorage.removeItem(PANEL_KEY);
    // global.css reads this to make room for the panel on a wide screen.
    document.documentElement.toggleAttribute('data-switch-panel', panelOpen);
  }, [panelOpen]);
  const closePanel = useCallback(() => {
    setPanelOpen(false);
    panelButtonRef.current?.focus();
  }, []);
  return (
    <>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <TestToolbar panelOpen={panelOpen} onTogglePanel={() => setPanelOpen((value) => !value)} panelButtonRef={panelButtonRef} />
      <Header />
      <LateBanner />
      <main id="main" ref={mainRef} className={styles.main}>
        <Outlet />
      </main>
      <Footer />
      <Toasts />
      <NewsletterPopup />
      <CookieBanner />
      {panelOpen && <SwitchPanel onClose={closePanel} />}
    </>
  );
}
