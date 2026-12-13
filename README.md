# The Test Batch

A demo bakery shop built to be tested. It is the system under test for Playwright (TypeScript) training videos, and you can run the exact same site on your own machine.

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

Then open http://localhost:4173. Everything runs offline: no accounts, no Docker, no external fonts or scripts.

While changing the site, `npm run dev` gives you hot reloading on http://localhost:5173.

## What is in the shop

| Page | What it is good for |
|---|---|
| `/` | Home page with featured bakes |
| `/bakes` | Listing loaded through the API with skeletons, debounced search, filters, sort and pagination |
| `/bakes/:slug` | Size and quantity, tabs whose hidden panels stay in the DOM |
| `/basket` | A table with the same "Remove" button on every row |
| `/login`, `/account`, `/admin` | Sign in, sessions and a role-gated page |
| `/control` | Bug and chaos switches for your own sandbox |
| `/api/*` | The REST API behind all of it |

Two things are on every page on purpose. The navigation links exist twice in the DOM (desktop menu and mobile drawer), with only one visible. A cookie banner covers the bottom of the page until it is dismissed.

Checkout, orders, the payment iframe and the inbox come in the next phase. See `DESIGN.md` for the full plan.

## Demo accounts

These exist in every sandbox. They are public on purpose.

| Account | Email | Password |
|---|---|---|
| Customer | `customer@thetestbatch.com` | `Croissant-123` |
| Admin | `admin@thetestbatch.com` | `Sourdough-123` |
| Locked out | `locked@thetestbatch.com` | `Brioche-123` |

## Sandboxes

The catalogue is fixed seed data that everyone shares and nobody can change. Everything else (basket, sessions, switches) belongs to a **sandbox**.

- A browser gets a sandbox through a cookie the first time it changes something. Visitors who only browse store nothing.
- A test creates one with `POST /api/sandbox`, then sends the id as the `tb_sandbox` cookie or the `X-Sandbox-Id` header.
- `DELETE /api/sandbox` resets it. Sandboxes expire 24 hours after last use.

So tests can run in parallel and in any order, and nothing one visitor does is ever seen by another.

`tests/fixtures.ts` wraps this up. Every test that imports `test` from it gets a fresh sandbox:

```ts
import { expect, test } from './fixtures';

test('three knots in the basket', async ({ page, sandbox }) => {
  await sandbox.addToBasket(4, 3);
  await sandbox.loginAs('customer');
  await sandbox.setSwitches({ 'api-delay': 500 });
  await page.goto('/basket');
  await expect(page.getByTestId('basket-total')).toHaveText('€10.20');
});
```

## Switches

Everything is off by default. Turn switches on at `/control`, or with `PUT /api/sandbox/switches` and a JSON body such as `{ "api-delay": 2000 }`. They only affect your own sandbox. The full list with examples is in [docs/switches.md](docs/switches.md).

## API

| Method and path | What it does |
|---|---|
| `GET /api/bakes` | List bakes. Query: `q`, `category`, `dietary`, `sort`, `page`, `pageSize`, `featured` |
| `GET /api/bakes/:slug` | One bake with description and reviews |
| `GET /api/catalogue` | Categories, dietary tags and allergens |
| `GET /api/basket` | The current basket |
| `POST /api/basket/items` | Add `{ bakeId, optionId?, quantity? }` |
| `PATCH /api/basket/items/:id` | Set `{ quantity }` |
| `DELETE /api/basket/items/:id`, `DELETE /api/basket` | Remove one line, or all of them |
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Sessions |
| `GET /api/account`, `GET /api/admin/bakes` | Need a session, and the admin role |
| `GET /api/sandbox`, `POST /api/sandbox`, `DELETE /api/sandbox` | Inspect, create and reset a sandbox |
| `GET /api/sandbox/switches`, `PUT /api/sandbox/switches` | Read and set switches |

Errors always look like `{ "error": { "code": "...", "message": "...", "fields": { } } }`.

## How it is built

- `src/` is the front end: React, React Router and CSS Modules, built with Vite. No UI library, so the markup only changes when this repo changes it.
- `server/` is the API, written with Hono. `server/app.ts` is the whole API. `server/node.ts` runs it on Node with a SQLite file, and `server/worker.ts` runs the same code on Cloudflare Workers with D1.
- `shared/` holds the types and the switch definitions used by both.
- `tests/` is the reference Playwright suite.
- `drizzle/` holds the database migrations, generated from `server/schema.ts` with `npm run db:generate`.

`npm run test:workers` runs the same tests against the Cloudflare Workers runtime locally, to check the two runtimes behave the same.

## Licence

MIT. See [LICENSE](LICENSE).
