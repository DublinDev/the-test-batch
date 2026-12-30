/**
 * The Test Batch API. One Hono app that runs unchanged on Node (local) and on Cloudflare Workers (hosted).
 * The only things the two runtimes supply are the database handle and the WebSocket upgrader.
 */
import { and, asc, count, desc, eq, gte, lt, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { UpgradeWebSocket } from 'hono/ws';
import { DEFAULT_SWITCHES, SWITCH_DEFINITIONS, mergeSwitches, type Switches } from '../shared/switches';
import type {
  ApiError,
  BakeListResponse,
  BakeSummary,
  Basket,
  BasketLine,
  CollectionOptions,
  Email,
  Order,
  OrderStatus,
  SandboxState,
  SiteConfig,
  StockLevel,
  User,
} from '../shared/types';
import { SEEDED_ACCOUNTS, publicUser } from './accounts';
import { ALLERGENS, BAKES, CATEGORIES, DIETARY_TAGS } from './catalogue';
import { docsPage, openApiDocument } from './openapi';
import * as schema from './schema';
import { stockFor } from './stock';

// Both drivers are used through the async interface. better-sqlite3 answers synchronously, and awaiting that is harmless.
export type Database = BaseSQLiteDatabase<'async', unknown, typeof schema>;

type SandboxRow = typeof schema.sandboxes.$inferSelect;

type Env = {
  Variables: {
    sandbox: SandboxRow | null;
    switches: Switches;
    user: User | null;
  };
};
type Ctx = Context<Env>;

export const SANDBOX_COOKIE = 'tb_sandbox';
export const SESSION_COOKIE = 'tb_session';
export const SANDBOX_HEADER = 'x-sandbox-id';

const SANDBOX_TTL_MS = 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 10 * 60 * 1000;
const MAX_BASKET_LINES = 30;
const MAX_QUANTITY = 99;
const MAX_SESSIONS = 20;
const MAX_BODY_BYTES = 16 * 1024;
/** The highest attempt number a sandbox can be created with. Far more retries than any test run needs. */
const MAX_ATTEMPT = 20;
const MAX_ORDERS = 50;
const MAX_EMAILS = 100;
const CAKE_MESSAGE_LIMIT = 40;
const TOPIC_MIN = 3;
const TOPIC_MAX = 200;
/** Across all visitors. Stops a script from filling the database, and is far more than real visitors will send. */
const MAX_TOPIC_REQUESTS_A_DAY = 200;

const SHOPS: CollectionOptions['shops'] = [
  { id: 'quay-street', name: 'Quay Street', address: '12 Quay Street' },
  { id: 'market-square', name: 'Market Square', address: '3 Market Square' },
  { id: 'station-road', name: 'Station Road', address: '48 Station Road' },
];
const COLLECTION_TIMES = ['08:00', '10:00', '12:00', '14:00', '16:00'];
const ORDER_STATUSES: OrderStatus[] = ['received', 'baking', 'ready', 'collected'];

/** The next five days, starting tomorrow, worked out in UTC so every runtime agrees. */
function collectionDays(now = Date.now()): CollectionOptions['days'] {
  const label = new Intl.DateTimeFormat('en-IE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return [1, 2, 3, 4, 5].map((offset) => {
    const day = new Date(now + offset * 24 * 60 * 60 * 1000);
    return { date: day.toISOString().slice(0, 10), label: label.format(day) };
  });
}

const formatEuros = (cents: number) => `€${(cents / 100).toFixed(2)}`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fail = (c: Ctx, status: 400 | 401 | 403 | 404 | 409 | 413 | 423 | 429 | 500, code: string, message: string, fields?: Record<string, string>) =>
  c.json<ApiError>({ error: { code, message, ...(fields ? { fields } : {}) } }, status);

/** A small seeded generator, so "20% of calls fail" fails the same calls in every fresh sandbox. */
function seededPercent(n: number): number {
  let t = (n * 0x9e3779b1 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % 100;
}

function readSwitches(row: SandboxRow | null): Switches {
  if (!row) return { ...DEFAULT_SWITCHES };
  try {
    return { ...DEFAULT_SWITCHES, ...(JSON.parse(row.switches) as Partial<Switches>) };
  } catch {
    return { ...DEFAULT_SWITCHES };
  }
}

const toSummary = ({ description: _d, reviews: _r, ...summary }: (typeof BAKES)[number]): BakeSummary => summary;

/**
 * Asked before every request that changes something. Returns false when the caller has made too many.
 * The hosted site backs this with Cloudflare's rate limiter. Locally there is no limit unless one is supplied.
 */
export type RateLimit = (kind: 'sandbox' | 'topic' | 'write', key: string) => Promise<boolean>;

export function createApp({ db, payOrigin, rateLimit }: { db: Database; payOrigin: string; rateLimit?: RateLimit }) {
  const app = new Hono<Env>();

  async function deleteSandboxData(id: string) {
    await db.delete(schema.basketItems).where(eq(schema.basketItems.sandboxId, id));
    await db.delete(schema.orders).where(eq(schema.orders.sandboxId, id));
    await db.delete(schema.emails).where(eq(schema.emails.sandboxId, id));
    await db.delete(schema.sessions).where(eq(schema.sessions.sandboxId, id));
    await db.delete(schema.sandboxes).where(eq(schema.sandboxes.id, id));
  }

  function setSandboxCookie(c: Ctx, id: string) {
    setCookie(c, SANDBOX_COOKIE, id, {
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure: new URL(c.req.url).protocol === 'https:',
      maxAge: SANDBOX_TTL_MS / 1000,
    });
  }

  async function createSandbox(c: Ctx, attempt = 0): Promise<SandboxRow> {
    const now = Date.now();
    // Housekeeping happens here, on a write that is already paying for a database call.
    const expired = await db
      .select({ id: schema.sandboxes.id })
      .from(schema.sandboxes)
      .where(lt(schema.sandboxes.lastUsedAt, now - SANDBOX_TTL_MS))
      .limit(20);
    for (const { id } of expired) await deleteSandboxData(id);

    const row: SandboxRow = {
      id: `sbx_${crypto.randomUUID().replaceAll('-', '')}`,
      createdAt: now,
      lastUsedAt: now,
      switches: '{}',
      chaosCounter: 0,
      attempt,
    };
    await db.insert(schema.sandboxes).values(row);
    setSandboxCookie(c, row.id);
    c.set('sandbox', row);
    c.set('switches', readSwitches(row));
    return row;
  }

  /** Sandboxes are created on the first write, so visitors who only browse store nothing. */
  const ensureSandbox = async (c: Ctx) => c.get('sandbox') ?? (await createSandbox(c));

  const sandboxState = (c: Ctx): SandboxState => {
    const row = c.get('sandbox');
    return {
      id: row?.id ?? null,
      switches: c.get('switches'),
      attempt: row?.attempt ?? 0,
      expiresAt: row ? new Date(row.lastUsedAt + SANDBOX_TTL_MS).toISOString() : null,
    };
  };

  app.onError((err, c) => {
    console.error(err);
    return fail(c, 500, 'server-error', 'Something went wrong on our side.');
  });

  app.use('/api/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  app.use(
    '/api/*',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => fail(c as unknown as Ctx, 413, 'too-large', 'Requests are limited to 16 KB.'),
    }),
  );

  // Limits on a public site: each address may only make so many changes a minute. Reading is never limited here.
  if (rateLimit) {
    app.use('/api/*', async (c, next) => {
      if (c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS') return next();
      const address = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for') ?? 'unknown';
      const kind = c.req.path === '/api/topic-requests' ? 'topic' : c.req.method === 'POST' && c.req.path === '/api/sandbox' ? 'sandbox' : 'write';
      if (!(await rateLimit(kind, address))) {
        c.header('Retry-After', '60');
        return fail(c, 429, 'rate-limited', 'Too many requests from your address. Wait a minute and try again.');
      }
      return next();
    });
  }

  // 1. Work out which sandbox this request belongs to: a header (tests) or a cookie (browsers).
  app.use('/api/*', async (c, next) => {
    const headerId = c.req.header(SANDBOX_HEADER);
    const id = headerId ?? getCookie(c, SANDBOX_COOKIE);
    let row: SandboxRow | null = null;
    if (id) {
      const now = Date.now();
      const rows = await db.select().from(schema.sandboxes).where(eq(schema.sandboxes.id, id)).limit(1);
      row = rows[0] ?? null;
      if (row && row.lastUsedAt < now - SANDBOX_TTL_MS) {
        await deleteSandboxData(row.id);
        row = null;
      }
      if (!row && headerId) {
        return fail(c, 400, 'unknown-sandbox', `Sandbox "${headerId}" does not exist or has expired. Create one with POST /api/sandbox.`);
      }
      if (row && row.lastUsedAt < now - TOUCH_INTERVAL_MS) {
        await db.update(schema.sandboxes).set({ lastUsedAt: now }).where(eq(schema.sandboxes.id, row.id));
        row = { ...row, lastUsedAt: now };
      }
    }
    c.set('sandbox', row);
    c.set('switches', readSwitches(row));

    let user: User | null = null;
    const token = getCookie(c, SESSION_COOKIE);
    if (row && token) {
      const found = await db
        .select()
        .from(schema.sessions)
        .where(and(eq(schema.sessions.token, token), eq(schema.sessions.sandboxId, row.id)))
        .limit(1);
      const account = found[0] && SEEDED_ACCOUNTS.find((a) => a.id === found[0].userId);
      if (account) user = publicUser(account);
    }
    c.set('user', user);
    await next();
  });

  // 2. Apply latency and failures. The sandbox endpoints are exempt so the switches can always be turned off again.
  // Topic requests are exempt because they are real, not part of the demo.
  app.use('/api/*', async (c, next) => {
    const path = c.req.path;
    if (path.startsWith('/api/sandbox') || path === '/api/health' || path === '/api/config' || path === '/api/docs' || path === '/api/openapi.json' || path === '/api/topic-requests' || path.startsWith('/api/ws')) return next();
    const switches = c.get('switches');
    const sandbox = c.get('sandbox');
    if (switches['api-delay'] > 0) await sleep(switches['api-delay']);
    // Unlike the failure rate, this one goes away on a retry: the retried test's sandbox carries a higher attempt number.
    if (sandbox && sandbox.attempt < switches['api-fails-first-attempts']) {
      return fail(c, 500, 'chaos', 'This failure was caused by the "api-fails-first-attempts" switch.');
    }
    if (switches['api-failure-rate'] > 0 && sandbox) {
      const rows = await db
        .update(schema.sandboxes)
        .set({ chaosCounter: sql`${schema.sandboxes.chaosCounter} + 1` })
        .where(eq(schema.sandboxes.id, sandbox.id))
        .returning({ n: schema.sandboxes.chaosCounter });
      if (seededPercent(rows[0]?.n ?? 0) < switches['api-failure-rate']) {
        return fail(c, 500, 'chaos', 'This failure was caused by the "api-failure-rate" switch.');
      }
    }
    return next();
  });

  app.get('/api/openapi.json', (c) => c.json(openApiDocument()));
  app.get('/api/docs', (c) => c.html(docsPage()));

  app.get('/api/config', (c) => c.json<SiteConfig>({ payOrigin }));

  app.get('/api/health', (c) => c.json({ ok: true, runtime: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown' }));

  // ---------- Sandbox ----------

  app.get('/api/sandbox', (c) => c.json(sandboxState(c)));

  app.post('/api/sandbox', async (c) => {
    // A test can say which attempt this is, so the "api-fails-first-attempts" switch knows when to stop failing.
    const body = (await c.req.json().catch(() => null)) as { attempt?: unknown } | null;
    const attempt = body?.attempt ?? 0;
    if (typeof attempt !== 'number' || !Number.isInteger(attempt) || attempt < 0 || attempt > MAX_ATTEMPT) {
      return fail(c, 400, 'validation', `"attempt" must be a whole number from 0 to ${MAX_ATTEMPT}.`);
    }
    // Always a brand new sandbox, even if the caller already had one.
    await createSandbox(c, attempt);
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json(sandboxState(c), 201);
  });

  app.delete('/api/sandbox', async (c) => {
    const row = c.get('sandbox');
    if (row) await deleteSandboxData(row.id);
    deleteCookie(c, SANDBOX_COOKIE, { path: '/' });
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.body(null, 204);
  });

  app.get('/api/sandbox/switches', (c) => c.json({ switches: c.get('switches'), definitions: SWITCH_DEFINITIONS }));

  app.put('/api/sandbox/switches', async (c) => {
    const body = await c.req.json().catch(() => null);
    let next: Switches;
    try {
      next = mergeSwitches(c.get('switches'), body);
    } catch (err) {
      return fail(c, 400, 'validation', (err as Error).message);
    }
    const row = await ensureSandbox(c);
    const changed = Object.fromEntries(
      Object.entries(next).filter(([key, value]) => DEFAULT_SWITCHES[key as keyof Switches] !== value),
    );
    await db
      .update(schema.sandboxes)
      .set({ switches: JSON.stringify(changed), chaosCounter: 0 })
      .where(eq(schema.sandboxes.id, row.id));
    c.set('switches', next);
    return c.json(sandboxState(c));
  });

  // ---------- Catalogue ----------

  app.get('/api/catalogue', (c) => c.json({ categories: CATEGORIES, dietary: DIETARY_TAGS, allergens: ALLERGENS }));

  app.get('/api/bakes', async (c) => {
    const switches = c.get('switches');
    const query = (c.req.query('q') ?? '').trim().slice(0, 60);
    const category = c.req.query('category') ?? '';
    const dietary = (c.req.query('dietary') ?? '').split(',').filter(Boolean);
    const sort = c.req.query('sort') ?? 'featured';
    const featuredOnly = c.req.query('featured') === 'true';
    const pageSize = Math.min(Math.max(Number(c.req.query('pageSize')) || 6, 1), 24);

    if (switches['search-out-of-order'] && query) {
      // Shorter searches are slower, so "c" answers after "croissant".
      await sleep(Math.max(0, 1500 - query.length * 250));
    }

    let needle = query.toLowerCase();
    if (switches['search-drops-first-letter']) needle = needle.slice(1);

    let items = BAKES.filter(
      (bake) =>
        (!needle || bake.name.toLowerCase().includes(needle) || bake.summary.toLowerCase().includes(needle)) &&
        (!category || bake.category === category) &&
        (!featuredOnly || bake.featured) &&
        dietary.every((tag) => (bake.dietary as string[]).includes(tag)),
    );

    if (!switches['sort-does-not-sort']) {
      const sorters: Record<string, (a: (typeof BAKES)[number], b: (typeof BAKES)[number]) => number> = {
        featured: (a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id,
        'price-asc': (a, b) => a.priceCents - b.priceCents || a.id - b.id,
        'price-desc': (a, b) => b.priceCents - a.priceCents || a.id - b.id,
        name: (a, b) => a.name.localeCompare(b.name),
        rating: (a, b) => b.rating - a.rating || a.id - b.id,
      };
      items = [...items].sort(sorters[sort] ?? sorters.featured);
    }

    const total = items.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(Number(c.req.query('page')) || 1, 1), pageCount);
    return c.json<BakeListResponse>({
      items: items.slice((page - 1) * pageSize, page * pageSize).map(toSummary),
      total,
      page,
      pageSize,
      pageCount,
      query,
    });
  });

  app.get('/api/bakes/:slug', (c) => {
    const bake = BAKES.find((b) => b.slug === c.req.param('slug'));
    return bake ? c.json(bake) : fail(c, 404, 'not-found', 'We do not bake that one.');
  });

  // ---------- Stock ----------

  // Asked for separately from the bake, so the page can show the bake while the stock is still being checked.
  app.get('/api/stock/:slug', (c) => {
    const bake = BAKES.find((b) => b.slug === c.req.param('slug'));
    return bake ? c.json<StockLevel>(stockFor(bake)) : fail(c, 404, 'not-found', 'We do not bake that one.');
  });

  // ---------- Basket ----------

  const owner = (c: Ctx) => c.get('user')?.id ?? 'guest';

  async function readBasket(c: Ctx): Promise<Basket> {
    const sandbox = c.get('sandbox');
    if (!sandbox) return { items: [], itemCount: 0, totalCents: 0 };
    const rows = await db
      .select()
      .from(schema.basketItems)
      .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, owner(c))))
      .orderBy(asc(schema.basketItems.createdAt), asc(schema.basketItems.id));
    const items: BasketLine[] = [];
    for (const row of rows) {
      const bake = BAKES.find((b) => b.id === row.bakeId);
      const option = bake?.options.find((o) => o.id === row.optionId);
      if (!bake || !option) continue;
      items.push({
        id: row.id,
        bakeId: bake.id,
        slug: bake.slug,
        name: bake.name,
        image: bake.image,
        optionId: option.id,
        optionLabel: option.label,
        unitPriceCents: option.priceCents,
        quantity: row.quantity,
        lineTotalCents: option.priceCents * row.quantity,
      });
    }
    const totalCents = c.get('switches')['basket-total-rounding']
      ? // The bug: prices are converted to euros, multiplied as floating point numbers and rounded down.
        items.reduce((sum, line) => sum + Math.floor((line.unitPriceCents / 100) * line.quantity * 100), 0)
      : items.reduce((sum, line) => sum + line.lineTotalCents, 0);
    return { items, itemCount: items.reduce((sum, line) => sum + line.quantity, 0), totalCents };
  }

  const validQuantity = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_QUANTITY;

  app.get('/api/basket', async (c) => c.json(await readBasket(c)));

  app.post('/api/basket/items', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { bakeId?: unknown; optionId?: unknown; quantity?: unknown } | null;
    const bake = BAKES.find((b) => b.id === body?.bakeId);
    if (!bake) return fail(c, 400, 'validation', 'Choose a bake to add.', { bakeId: 'Unknown bake.' });
    const option = bake.options.find((o) => o.id === (body?.optionId ?? bake.options[0].id));
    if (!option) return fail(c, 400, 'validation', 'Choose one of the available options.', { optionId: 'Unknown option.' });
    const quantity = body?.quantity ?? 1;
    if (!validQuantity(quantity)) {
      return fail(c, 400, 'validation', `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`, { quantity: 'Out of range.' });
    }

    const sandbox = await ensureSandbox(c);
    const lines = await db
      .select()
      .from(schema.basketItems)
      .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, owner(c))));
    const existing = lines.find((line) => line.bakeId === bake.id && line.optionId === option.id);
    if (existing) {
      await db
        .update(schema.basketItems)
        .set({ quantity: Math.min(existing.quantity + quantity, MAX_QUANTITY) })
        .where(eq(schema.basketItems.id, existing.id));
    } else {
      if (lines.length >= MAX_BASKET_LINES) {
        return fail(c, 400, 'basket-full', `A basket can hold ${MAX_BASKET_LINES} different items.`);
      }
      await db.insert(schema.basketItems).values({
        id: `line_${crypto.randomUUID().slice(0, 8)}`,
        sandboxId: sandbox.id,
        owner: owner(c),
        bakeId: bake.id,
        optionId: option.id,
        quantity,
        createdAt: Date.now(),
      });
    }
    return c.json(await readBasket(c), 201);
  });

  const lineFilter = (c: Ctx, sandboxId: string) =>
    and(
      eq(schema.basketItems.id, c.req.param('id') ?? ''),
      eq(schema.basketItems.sandboxId, sandboxId),
      eq(schema.basketItems.owner, owner(c)),
    );

  app.patch('/api/basket/items/:id', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { quantity?: unknown } | null;
    if (!validQuantity(body?.quantity)) {
      return fail(c, 400, 'validation', `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`, { quantity: 'Out of range.' });
    }
    const sandbox = c.get('sandbox');
    const updated = sandbox
      ? await db.update(schema.basketItems).set({ quantity: body!.quantity as number }).where(lineFilter(c, sandbox.id)).returning()
      : [];
    if (updated.length === 0) return fail(c, 404, 'not-found', 'That item is not in your basket.');
    return c.json(await readBasket(c));
  });

  app.delete('/api/basket/items/:id', async (c) => {
    const sandbox = c.get('sandbox');
    const removed = sandbox ? await db.delete(schema.basketItems).where(lineFilter(c, sandbox.id)).returning() : [];
    if (removed.length === 0) return fail(c, 404, 'not-found', 'That item is not in your basket.');
    return c.json(await readBasket(c));
  });

  app.delete('/api/basket', async (c) => {
    const sandbox = c.get('sandbox');
    if (sandbox) {
      await db
        .delete(schema.basketItems)
        .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, owner(c))));
    }
    return c.json(await readBasket(c));
  });

  // ---------- Sign in ----------

  app.get('/api/auth/me', (c) => c.json({ user: c.get('user') }));

  app.post('/api/auth/login', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const fields: Record<string, string> = {};
    if (!email) fields.email = 'Enter your email address.';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fields.email = 'Enter an email address in the format name@example.com.';
    if (!password) fields.password = 'Enter your password.';
    if (Object.keys(fields).length > 0) return fail(c, 400, 'validation', 'Check the highlighted fields.', fields);

    const account = SEEDED_ACCOUNTS.find((a) => a.email === email);
    if (!account || account.password !== password) {
      return fail(c, 401, 'invalid-credentials', 'That email and password do not match.');
    }
    if (account.locked) {
      return fail(c, 423, 'account-locked', 'This account is locked. Contact the bakery to unlock it.');
    }

    const sandbox = await ensureSandbox(c);
    const existing = await db
      .select({ token: schema.sessions.token })
      .from(schema.sessions)
      .where(eq(schema.sessions.sandboxId, sandbox.id));
    if (existing.length >= MAX_SESSIONS) {
      await db.delete(schema.sessions).where(eq(schema.sessions.sandboxId, sandbox.id));
    }
    const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '');
    await db.insert(schema.sessions).values({ token, sandboxId: sandbox.id, userId: account.id, createdAt: Date.now() });

    // Whatever the visitor put in the basket before signing in comes with them.
    const guestLines = await db
      .select()
      .from(schema.basketItems)
      .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, 'guest')));
    if (guestLines.length > 0) {
      const userLines = await db
        .select()
        .from(schema.basketItems)
        .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, account.id)));
      for (const line of guestLines) {
        const match = userLines.find((l) => l.bakeId === line.bakeId && l.optionId === line.optionId);
        if (match) {
          await db
            .update(schema.basketItems)
            .set({ quantity: Math.min(match.quantity + line.quantity, MAX_QUANTITY) })
            .where(eq(schema.basketItems.id, match.id));
          await db.delete(schema.basketItems).where(eq(schema.basketItems.id, line.id));
        } else {
          await db.update(schema.basketItems).set({ owner: account.id }).where(eq(schema.basketItems.id, line.id));
        }
      }
    }

    setCookie(c, SESSION_COOKIE, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure: new URL(c.req.url).protocol === 'https:',
      maxAge: SANDBOX_TTL_MS / 1000,
    });
    return c.json({ user: publicUser(account) });
  });

  app.post('/api/auth/logout', async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.body(null, 204);
  });

  app.get('/api/account', (c) => {
    const user = c.get('user');
    return user ? c.json({ user }) : fail(c, 401, 'signed-out', 'Sign in to see your account.');
  });

  app.get('/api/admin/bakes', (c) => {
    const user = c.get('user');
    if (!user) return fail(c, 401, 'signed-out', 'Sign in to continue.');
    if (user.role !== 'admin') return fail(c, 403, 'forbidden', 'Only bakery staff can see this page.');
    return c.json({ items: BAKES.map(toSummary) });
  });

  // ---------- Checkout and orders ----------

  type OrderRow = typeof schema.orders.$inferSelect;

  const toOrder = (row: OrderRow): Order => ({
    id: row.id,
    number: row.number,
    status: row.status as OrderStatus,
    createdAt: new Date(row.createdAt).toISOString(),
    name: row.name,
    email: row.email,
    phone: row.phone,
    cakeMessage: row.cakeMessage,
    shop: row.shop,
    shopName: SHOPS.find((shop) => shop.id === row.shop)?.name ?? row.shop,
    date: row.date,
    time: row.time,
    items: JSON.parse(row.items) as BasketLine[],
    totalCents: row.totalCents,
    cardLast4: row.cardLast4,
  });

  async function sendEmail(sandboxId: string, to: string, subject: string, body: string) {
    const existing = await db.select({ id: schema.emails.id }).from(schema.emails).where(eq(schema.emails.sandboxId, sandboxId));
    if (existing.length >= MAX_EMAILS) return;
    await db.insert(schema.emails).values({
      id: `mail_${crypto.randomUUID().slice(0, 8)}`,
      sandboxId,
      toAddress: to,
      subject,
      body,
      createdAt: Date.now(),
    });
  }

  app.get('/api/collection', (c) => c.json<CollectionOptions>({ shops: SHOPS, days: collectionDays(), times: COLLECTION_TIMES }));

  app.post('/api/orders', async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
    const name = text('name');
    const email = text('email').toLowerCase();
    const phone = text('phone');
    const cakeMessage = text('cakeMessage');
    const shop = text('shop');
    const date = text('date');
    const time = text('time');
    const paymentToken = text('paymentToken');
    const cardLast4 = text('cardLast4');

    const fields: Record<string, string> = {};
    if (name.length < 2) fields.name = 'Enter your full name.';
    else if (name.length > 60) fields.name = 'Your name must be 60 characters or fewer.';
    if (!email) fields.email = 'Enter your email address.';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) fields.email = 'Enter an email address in the format name@example.com.';
    if (!phone) fields.phone = 'Enter a phone number we can reach you on.';
    else if (!/^\+?[\d\s-]{7,20}$/.test(phone)) fields.phone = 'Enter a phone number using only digits, spaces and dashes.';
    if (cakeMessage.length > CAKE_MESSAGE_LIMIT) fields.cakeMessage = `Your message must be ${CAKE_MESSAGE_LIMIT} characters or fewer.`;
    if (!SHOPS.some((s) => s.id === shop)) fields.shop = 'Choose a shop to collect from.';
    if (!collectionDays().some((d) => d.date === date)) fields.date = 'Choose a collection day.';
    if (!COLLECTION_TIMES.includes(time)) fields.time = 'Choose a collection time.';
    if (!/^tok_[a-z0-9]{20}$/.test(paymentToken) || !/^\d{4}$/.test(cardLast4)) fields.payment = 'Enter your card details to pay.';
    if (Object.keys(fields).length > 0) return fail(c, 400, 'validation', 'Check the highlighted fields.', fields);

    const sandbox = c.get('sandbox');
    const switches = c.get('switches');
    if (!sandbox) return fail(c, 400, 'empty-basket', 'Your basket is empty.');

    if (!switches['double-submit-order']) {
      // A payment can only be used once. Sending the same one again returns the order it already paid for,
      // so a request that is retried after a lost answer does no harm.
      const paid = await db
        .select()
        .from(schema.orders)
        .where(and(eq(schema.orders.sandboxId, sandbox.id), eq(schema.orders.paymentToken, paymentToken)))
        .limit(1);
      if (paid[0]) return c.json(toOrder(paid[0]));
    }

    const basket = await readBasket(c);
    if (basket.items.length === 0) return fail(c, 400, 'empty-basket', 'Your basket is empty.');

    if (switches['double-submit-order']) {
      // The bug: a slow, unguarded order. A second click while this one is in flight creates a second order.
      await sleep(800);
    }

    const existing = await db.select({ id: schema.orders.id }).from(schema.orders).where(eq(schema.orders.sandboxId, sandbox.id));
    if (existing.length >= MAX_ORDERS) return fail(c, 409, 'order-limit', `A sandbox can hold ${MAX_ORDERS} orders. Reset it on the control page.`);

    const row: OrderRow = {
      id: `ord_${crypto.randomUUID().slice(0, 8)}`,
      sandboxId: sandbox.id,
      owner: owner(c),
      number: `TB-${1001 + existing.length}`,
      status: 'received',
      createdAt: Date.now(),
      name,
      email,
      phone,
      cakeMessage,
      shop,
      date,
      time,
      items: JSON.stringify(basket.items),
      totalCents: basket.totalCents,
      paymentToken,
      cardLast4,
    };
    await db.insert(schema.orders).values(row);
    await db
      .delete(schema.basketItems)
      .where(and(eq(schema.basketItems.sandboxId, sandbox.id), eq(schema.basketItems.owner, owner(c))));

    const order = toOrder(row);
    const day = collectionDays().find((d) => d.date === date)?.label ?? date;
    await sendEmail(
      sandbox.id,
      email,
      `Your order ${order.number} is confirmed`,
      [
        `Hello ${name},`,
        '',
        `Thank you for your order. Collect it from ${order.shopName} on ${day} at ${time}.`,
        '',
        ...order.items.map((line) => `${line.quantity} x ${line.name} (${line.optionLabel}): ${formatEuros(line.lineTotalCents)}`),
        '',
        `Total paid: ${formatEuros(order.totalCents)}`,
        ...(cakeMessage ? ['', `Message on your cake: "${cakeMessage}"`] : []),
        '',
        `Your order number is ${order.number}.`,
        '',
        'The Test Batch',
      ].join('\n'),
    );
    return c.json(order, 201);
  });

  app.get('/api/orders', async (c) => {
    const sandbox = c.get('sandbox');
    if (!sandbox) return c.json({ items: [] as Order[] });
    const rows = await db
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.sandboxId, sandbox.id), eq(schema.orders.owner, owner(c))))
      .orderBy(desc(schema.orders.createdAt), desc(schema.orders.number));
    return c.json({ items: rows.map(toOrder) });
  });

  app.get('/api/orders/:number', async (c) => {
    const sandbox = c.get('sandbox');
    const rows = sandbox
      ? await db
          .select()
          .from(schema.orders)
          .where(and(eq(schema.orders.sandboxId, sandbox.id), eq(schema.orders.number, c.req.param('number'))))
          .limit(1)
      : [];
    const row = rows[0];
    // Staff can open any order. Everyone else only their own.
    if (!row || (row.owner !== owner(c) && c.get('user')?.role !== 'admin')) return fail(c, 404, 'not-found', 'We could not find that order.');
    return c.json(toOrder(row));
  });

  const requireAdmin = (c: Ctx) => {
    const user = c.get('user');
    if (!user) return fail(c, 401, 'signed-out', 'Sign in to continue.');
    if (user.role !== 'admin') return fail(c, 403, 'forbidden', 'Only bakery staff can see this page.');
    return null;
  };

  app.get('/api/admin/orders', async (c) => {
    const refused = requireAdmin(c);
    if (refused) return refused;
    const rows = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.sandboxId, c.get('sandbox')!.id))
      .orderBy(desc(schema.orders.createdAt), desc(schema.orders.number));
    return c.json({ items: rows.map(toOrder) });
  });

  app.patch('/api/admin/orders/:number', async (c) => {
    const refused = requireAdmin(c);
    if (refused) return refused;
    const body = (await c.req.json().catch(() => null)) as { status?: unknown } | null;
    const status = body?.status as OrderStatus;
    if (!ORDER_STATUSES.includes(status)) {
      return fail(c, 400, 'validation', `Status must be one of: ${ORDER_STATUSES.join(', ')}.`, { status: 'Unknown status.' });
    }
    const sandbox = c.get('sandbox')!;
    const updated = await db
      .update(schema.orders)
      .set({ status })
      .where(and(eq(schema.orders.sandboxId, sandbox.id), eq(schema.orders.number, c.req.param('number'))))
      .returning();
    if (!updated[0]) return fail(c, 404, 'not-found', 'We could not find that order.');
    if (status === 'ready') {
      const order = toOrder(updated[0]);
      await sendEmail(
        sandbox.id,
        order.email,
        `Your order ${order.number} is ready to collect`,
        `Hello ${order.name},\n\nYour order ${order.number} is ready and waiting at ${order.shopName}.\n\nThe Test Batch`,
      );
    }
    return c.json(toOrder(updated[0]));
  });

  // ---------- Inbox ----------

  type EmailRow = typeof schema.emails.$inferSelect;
  const toEmail = (row: EmailRow): Email => ({
    id: row.id,
    to: row.toAddress,
    subject: row.subject,
    body: row.body,
    sentAt: new Date(row.createdAt).toISOString(),
  });

  // Every email the site "sends" lands here instead, visible only inside the sandbox that caused it.
  app.get('/api/inbox', async (c) => {
    const sandbox = c.get('sandbox');
    if (!sandbox) return c.json({ items: [] as Email[] });
    const to = c.req.query('to')?.trim().toLowerCase();
    const rows = await db
      .select()
      .from(schema.emails)
      .where(to ? and(eq(schema.emails.sandboxId, sandbox.id), eq(schema.emails.toAddress, to)) : eq(schema.emails.sandboxId, sandbox.id))
      .orderBy(desc(schema.emails.createdAt), desc(schema.emails.id));
    return c.json({ items: rows.map(toEmail) });
  });

  app.get('/api/inbox/:id', async (c) => {
    const sandbox = c.get('sandbox');
    const rows = sandbox
      ? await db
          .select()
          .from(schema.emails)
          .where(and(eq(schema.emails.sandboxId, sandbox.id), eq(schema.emails.id, c.req.param('id'))))
          .limit(1)
      : [];
    return rows[0] ? c.json(toEmail(rows[0])) : fail(c, 404, 'not-found', 'That email is not in your inbox.');
  });

  // ---------- Topic requests ----------

  // The form on /learning/aviation. Only the topic is stored: no name, no email and no address.
  app.post('/api/topic-requests', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { topic?: unknown; website?: unknown } | null;
    // Control characters go too, because the list is read in a terminal.
    const topic = typeof body?.topic === 'string' ? body.topic.replace(/[\p{C}\s]+/gu, ' ').trim() : '';
    if (topic.length < TOPIC_MIN || topic.length > TOPIC_MAX) {
      return fail(c, 400, 'validation', 'Check the topic.', { topic: `Use ${TOPIC_MIN} to ${TOPIC_MAX} characters.` });
    }
    if (/https?:|www\./i.test(topic)) return fail(c, 400, 'validation', 'Check the topic.', { topic: 'Leave out links.' });
    // Visitors never see the "website" field, so only a script fills it in. It gets the usual answer and nothing is stored.
    if (body?.website) return c.json({ ok: true }, 201);

    const now = Date.now();
    const today = await db
      .select({ n: count() })
      .from(schema.topicRequests)
      .where(gte(schema.topicRequests.createdAt, now - 24 * 60 * 60 * 1000));
    if ((today[0]?.n ?? 0) >= MAX_TOPIC_REQUESTS_A_DAY) {
      return fail(c, 429, 'too-many-topics', 'There have been a lot of requests today. Please try again tomorrow.');
    }
    await db.insert(schema.topicRequests).values({ id: crypto.randomUUID(), topic, createdAt: now });
    return c.json({ ok: true }, 201);
  });

  return app;
}

/**
 * WebSocket routes are added separately because each runtime upgrades connections its own way.
 * For now this is a single echo endpoint, the seed of the support chat.
 */
export function addWebSocketRoutes(app: ReturnType<typeof createApp>, upgradeWebSocket: UpgradeWebSocket) {
  app.get(
    '/api/ws/echo',
    upgradeWebSocket(() => ({
      onOpen: (_event, ws) => ws.send('The Test Batch says hello.'),
      onMessage: (event, ws) => ws.send(`echo: ${String(event.data).slice(0, 500)}`),
    })),
  );
}

export function addApiNotFound(app: ReturnType<typeof createApp>) {
  app.all('/api/*', (c) => c.json<ApiError>({ error: { code: 'not-found', message: 'No such API endpoint.' } }, 404));
}
