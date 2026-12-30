# The Test Batch

[![Tests](https://github.com/DublinDev/the-test-batch/actions/workflows/tests.yml/badge.svg)](https://github.com/DublinDev/the-test-batch/actions/workflows/tests.yml)

A demo bakery shop built to be tested. It is the system under test for Playwright (TypeScript) training videos, and you can run the exact same site on your own machine.

A public copy runs at https://thetestbatch.com. It is a convenience, not a dependency: the tests in this repo never use it.

> Demo site. No real orders or payments. Never enter a real password.

![The bakes listing page](docs/screenshot-bakes.png)

## Quick start

You need Node 22 or newer.

```bash
npm ci
npx playwright install chromium
npx playwright test
```

The tests build and start the site themselves. To look around by hand:

```bash
npm run build
npm start
```

Then open http://localhost:4173. The pretend payment provider starts alongside it on http://localhost:4174, which makes it a genuinely different origin. Everything runs offline: no accounts, no Docker, no external fonts or scripts.

While changing the site, `npm run dev` gives you hot reloading on http://localhost:5173.

## What is in the shop

| Page | What it is good for |
|---|---|
| `/` | Home page with featured bakes |
| `/about` | What the site is and how to use it |
| `/bakes` | Listing loaded through the API with skeletons, debounced search, filters, sort and pagination |
| `/bakes/:slug` | Size and quantity, tabs whose hidden panels stay in the DOM, and a stock level from its own API call that a test can only pin down by mocking it |
| `/basket` | A table with the same "Remove" button on every row |
| `/checkout` | Three steps with validation, required fields marked by an asterisk drawn in CSS, and a card form in an iframe from a second origin |
| `/orders/:number` | Order confirmation and details |
| `/login`, `/account`, `/admin` | Sign in, sessions, an orders table with a "View" link per row, and a role-gated page where staff change order status |
| `/inbox` | Every email the site would have sent. Nothing is ever really sent |
| `/control` | Bug and chaos switches for your own sandbox |
| `/api/*` | The REST API behind all of it, documented at `/api/docs` and `/api/openapi.json` |

Two things are on every page on purpose. The navigation links exist twice in the DOM (desktop menu and mobile drawer), with only one visible. A cookie banner covers the bottom of the page until it is dismissed.

The site also responds to display preferences: reduced motion, more contrast and forced colours each change something a test can check. `tests/preferences.spec.ts` shows how.

Payments are pretend. In the card form, `4242 4242 4242 4242` is approved and `4000 0000 0000 0002` is declined, with any future expiry date and any three digits.

See `DESIGN.md` for the full plan and what comes next.

## Demo accounts

These exist in every sandbox. They are public on purpose.

| Account | Email | Password |
|---|---|---|
| Customer | `customer@thetestbatch.com` | `Croissant-123` |
| Admin | `admin@thetestbatch.com` | `Sourdough-123` |
| Locked out | `locked@thetestbatch.com` | `Brioche-123` |

## Sandboxes

The catalogue is fixed seed data that everyone shares and nobody can change. Everything else (basket, sessions, orders, inbox, switches) belongs to a **sandbox**.

- A browser gets a sandbox through a cookie the first time it changes something. Visitors who only browse store nothing.
- A test creates one with `POST /api/sandbox`, then sends the id as the `tb_sandbox` cookie or the `X-Sandbox-Id` header.
- `DELETE /api/sandbox` resets it. Sandboxes expire 24 hours after last use.
- A sandbox can be told which attempt of a test it belongs to, with `POST /api/sandbox` and `{ "attempt": 1 }`. The `api-fails-first-attempts` switch uses it to fail a test a set number of times and then let a retry pass.

So tests can run in parallel and in any order, and nothing one visitor does is ever seen by another.

`tests/fixtures.ts` wraps this up. Every test that imports `test` from it gets a fresh sandbox:

```ts
import { expect, test } from './fixtures';

test('three knots in the basket', async ({ basketPage, sandbox }) => {
  await sandbox.addToBasket(4, 3);
  await sandbox.loginAs('customer');
  await sandbox.placeOrder();
  await sandbox.addToBasket(4, 3);
  await sandbox.setSwitches({ 'api-delay': 500 });
  await basketPage.goto();
  await expect(basketPage.total).toHaveText('€10.20');
});
```

`basketPage` is a page object. The same file hands those out too, and [tests/README.md](tests/README.md) explains how the suite is put together.

## Switches

Everything is off by default. Turn switches on in the "Live switches" panel beside any page, at `/control`, or with `PUT /api/sandbox/switches` and a JSON body such as `{ "api-delay": 2000 }`. They only affect your own sandbox. The full list with examples is in [docs/switches.md](docs/switches.md).

## Examples

`examples/` holds small demonstrations of one Playwright feature each. Every test there can be read on its own: it imports only from `@playwright/test`, with no fixtures or helpers from `tests/`. The list, and how to run them, is in [examples/README.md](examples/README.md).

They run as part of `npm test`, except the few that fail on purpose. Those have their own config.

## API

The full reference is served by the site itself at `/api/docs`, with an OpenAPI document at `/api/openapi.json`. It covers the catalogue, basket, checkout and orders, accounts, admin, inbox and sandbox endpoints.

Errors always look like `{ "error": { "code": "...", "message": "...", "fields": { } } }`.

## How it is built

- `src/` is the front end: React, React Router and CSS Modules, built with Vite. No UI library, so the markup only changes when this repo changes it.
- `server/` is the API, written with Hono. `server/app.ts` is the whole API. `server/node.ts` runs it on Node with a SQLite file, and `server/worker.ts` runs the same code on Cloudflare Workers with D1. `server/pay.ts` is Crumb Pay, the pretend payment provider on the second origin.
- `shared/` holds the types and the switch definitions used by both.
- `tests/` is the reference Playwright suite, built with page objects. See [tests/README.md](tests/README.md).
- `examples/` holds one-feature demonstrations that import nothing from `tests/`.
- `public/learning/aviation/` is a separate set of static pages on how aviation works. Its "Request a topic" form is the one thing on the site that saves real data. `npm run topic-requests` lists what visitors asked for. It needs a Cloudflare sign-in, because no page or endpoint shows the list.
- `drizzle/` holds the database migrations, generated from `server/schema.ts` with `npm run db:generate`.

`npm run test:workers` runs the same tests against the Cloudflare Workers runtime locally, to check the two runtimes behave the same.

## Licence

MIT. See [LICENSE](LICENSE).
