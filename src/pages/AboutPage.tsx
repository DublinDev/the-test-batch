import { Link } from 'react-router';
import { SWITCH_DEFINITIONS } from '../../shared/switches';
import { profile } from '../content/profile';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const REPO = 'https://github.com/DublinDev/the-test-batch';

/** What the site is made of. Keep it in step with "How it is built" in the README. */
const STACK = [
  {
    part: 'Pages',
    tools: 'React, React Router and CSS Modules, built with Vite',
    why: 'The kind of single-page app most teams test at work, with content that re-renders and class names that are generated.',
  },
  {
    part: 'API',
    tools: 'Hono',
    why: 'One small app that runs unchanged on Node and on Cloudflare Workers.',
  },
  {
    part: 'Data',
    tools: 'SQLite through Drizzle',
    why: 'A file on your own machine and Cloudflare D1 on the public copy, with the same tables and queries in both.',
  },
  {
    part: 'Payment form',
    tools: 'Crumb Pay, a second small Hono app',
    why: 'It is served from a different address, so the card form at checkout is a real iframe from another origin.',
  },
  {
    part: 'Hosting',
    tools: 'Cloudflare Workers and D1',
    why: 'Runs the public copy. Your own copy needs only Node.',
  },
  {
    part: 'Tests',
    tools: 'Playwright, run by GitHub Actions',
    why: 'Every change is tested on Node and again on the Workers runtime, to check the two behave the same.',
  },
  {
    part: 'Fonts',
    tools: 'Fraunces and Inter',
    why: 'Shipped with the site instead of fetched from a font service, so it works offline.',
  },
];

/** Explains what the site is for and how to use it, for people arriving from a video or a search. */
export function AboutPage() {
  usePageTitle('About this site');
  return (
    <div className={styles.about}>
      <h1>About this site</h1>
      <p className={styles.heroLead}>
        The Test Batch is not a real bakery. It is a practice site for people learning test automation, built so that
        you always have something realistic, stable and safe to write tests against.
      </p>
      <p className={ui.notice}>Nothing here is real. No orders are baked, no payments are taken and no email is sent.</p>

      {profile && (
        <p>
          It is built and maintained by <Link to="/about-me">{profile.name}</Link>.
        </p>
      )}

      <nav aria-label="On this page" className={`${ui.card} ${styles.panel} ${styles.contents}`}>
        <h2>On this page</h2>
        <ul>
          <li>
            <a href="#what">What you can do here</a>
          </li>
          <li>
            <a href="#sandbox">Your own private sandbox</a>
          </li>
          <li>
            <a href="#accounts">Demo accounts and test cards</a>
          </li>
          <li>
            <a href="#switches">Breaking it on purpose</a>
          </li>
          <li>
            <a href="#testers">For test authors</a>
          </li>
          <li>
            <a href="#stack">The tech stack</a>
          </li>
          <li>
            <a href="#run">Running your own copy</a>
          </li>
        </ul>
      </nav>

      <section aria-labelledby="what">
        <h2 id="what">What you can do here</h2>
        <p>Use it like any online shop. Every part of it was built with a testing problem in mind.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Try this</th>
              <th scope="col">What it is good practice for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <Link to="/bakes">Search, filter and sort the bakes</Link>
              </td>
              <td>Content that loads late, a search that waits for you to stop typing, and six identical buttons</td>
            </tr>
            <tr>
              <td>
                <Link to="/bakes/butter-croissant">Open a bake</Link>
              </td>
              <td>Tabs whose hidden panels stay in the page, and a price that follows your choices</td>
            </tr>
            <tr>
              <td>
                <Link to="/basket">Fill your basket</Link>
              </td>
              <td>A table with the same button on every row, and messages that disappear by themselves</td>
            </tr>
            <tr>
              <td>
                <Link to="/checkout">Check out</Link>
              </td>
              <td>A form in steps with validation, and a card form inside an iframe from another address</td>
            </tr>
            <tr>
              <td>
                <Link to="/login">Sign in</Link>
              </td>
              <td>Sessions, a customer and a staff role, and an account that is locked out</td>
            </tr>
            <tr>
              <td>
                <Link to="/inbox">Read the inbox</Link>
              </td>
              <td>Flows that depend on an email, without any real email</td>
            </tr>
          </tbody>
        </table>
        <p>
          Two things follow you around on purpose. The menu links exist twice in every page, once for wide screens and
          once for phones, with only one visible. And a cookie banner covers the bottom of the page until you dismiss it.
        </p>
      </section>

      <section aria-labelledby="sandbox">
        <h2 id="sandbox">Your own private sandbox</h2>
        <p>
          The bakes are the same for everyone and never change. Everything else belongs to a sandbox that is yours alone:
          your basket, your orders, your inbox, your sign-in and your switches. Nobody else can see or change it, and you
          cannot affect anyone else.
        </p>
        <p>
          A sandbox is created the first time you change something, and it is deleted 24 hours after you last used it.
          To start again sooner, press "Reset my sandbox" on the <Link to="/control">control page</Link>.
        </p>
      </section>

      <section aria-labelledby="accounts">
        <h2 id="accounts">Demo accounts and test cards</h2>
        <p>These are public on purpose. Never type a real password or a real card number into this site.</p>
        <table>
          <caption className="visually-hidden">Demo accounts</caption>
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
                <code className={styles.code}>customer@thetestbatch.com</code>
              </td>
              <td>
                <code className={styles.code}>Croissant-123</code>
              </td>
            </tr>
            <tr>
              <td>Staff</td>
              <td>
                <code className={styles.code}>admin@thetestbatch.com</code>
              </td>
              <td>
                <code className={styles.code}>Sourdough-123</code>
              </td>
            </tr>
            <tr>
              <td>Locked out</td>
              <td>
                <code className={styles.code}>locked@thetestbatch.com</code>
              </td>
              <td>
                <code className={styles.code}>Brioche-123</code>
              </td>
            </tr>
          </tbody>
        </table>
        <table style={{ marginTop: '1.5rem' }}>
          <caption className="visually-hidden">Test cards</caption>
          <thead>
            <tr>
              <th scope="col">Card number</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code className={styles.code}>4242 4242 4242 4242</code>
              </td>
              <td>Approved</td>
            </tr>
            <tr>
              <td>
                <code className={styles.code}>4000 0000 0000 0002</code>
              </td>
              <td>Declined</td>
            </tr>
          </tbody>
        </table>
        <p className={ui.muted} style={{ marginTop: '0.75rem' }}>
          Use any expiry date in the future and any three digits for the security code.
        </p>
      </section>

      <section aria-labelledby="switches">
        <h2 id="switches">Breaking it on purpose</h2>
        <p>
          By default the site behaves itself. The <Link to="/control">control page</Link> has switches that make it slow,
          unreliable or plain wrong, so you can watch a test catch a problem or learn to write one that survives it. They
          only affect your sandbox.
        </p>
        <ul className={styles.switchList}>
          {SWITCH_DEFINITIONS.map((def) => (
            <li key={def.id}>
              <strong>{def.label}.</strong> {def.description}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="testers">
        <h2 id="testers">For test authors</h2>
        <ul>
          <li>
            The whole shop runs on a REST API, described in the <a href="/api/docs">API reference</a>. Use it to set up
            data quickly instead of clicking through pages.
          </li>
          <li>
            Give every test its own sandbox: call <code className={styles.code}>POST /api/sandbox</code> and keep the
            cookie it sets, or send the returned id in an <code className={styles.code}>X-Sandbox-Id</code> header. Tests
            can then run in parallel without ever seeing each other's data.
          </li>
          <li>
            Set switches from a test with <code className={styles.code}>PUT /api/sandbox/switches</code>.
          </li>
          <li>
            Read emails from a test with <code className={styles.code}>GET /api/inbox</code>.
          </li>
          <li>
            Please be gentle with this public copy. It has daily limits and answers "too many requests" when one address
            makes a lot of changes in a minute. For anything heavy, run your own copy.
          </li>
        </ul>
      </section>

      <section aria-labelledby="stack">
        <h2 id="stack">The tech stack</h2>
        <p>
          The whole site is written in TypeScript and kept small on purpose. There is no component library and nothing
          is loaded from anyone else's servers, so the markup only changes when the code in the repo changes.
        </p>
        <table>
          <caption className="visually-hidden">Tech stack</caption>
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Built with</th>
            </tr>
          </thead>
          <tbody>
            {STACK.map((row) => (
              <tr key={row.part}>
                <th scope="row">{row.part}</th>
                <td>
                  {row.tools}
                  <span className={`${ui.muted} ${styles.stackWhy}`}>{row.why}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="run">
        <h2 id="run">Running your own copy</h2>
        <p>
          The site is open source, and a copy on your own machine is the best way to follow along with a video. It needs
          Node 22 or newer, works offline, and comes with a full set of example Playwright tests.
        </p>
        <pre className={styles.codeBlock}>
          <code>{`git clone ${REPO}.git
cd the-test-batch
npm ci
npx playwright install chromium
npx playwright test`}</code>
        </pre>
        <p>
          <a href={REPO} className={ui.button}>
            View the code on GitHub
          </a>
        </p>
      </section>
    </div>
  );
}
