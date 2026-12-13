/**
 * The Test Batch API. One Hono app that runs unchanged on Node (local) and on Cloudflare Workers (hosted).
 * The only things the two runtimes supply are the database handle and the WebSocket upgrader.
 */
import { and, asc, eq, lt, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { UpgradeWebSocket } from 'hono/ws';
import { DEFAULT_SWITCHES, SWITCH_DEFINITIONS, mergeSwitches, type Switches } from '../shared/switches';
import type { ApiError, BakeListResponse, BakeSummary, Basket, BasketLine, SandboxState, User } from '../shared/types';
import { SEEDED_ACCOUNTS, publicUser } from './accounts';
import { ALLERGENS, BAKES, CATEGORIES, DIETARY_TAGS } from './catalogue';
import * as schema from './schema';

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fail = (c: Ctx, status: 400 | 401 | 403 | 404 | 413 | 423 | 500, code: string, message: string, fields?: Record<string, string>) =>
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

export function createApp({ db }: { db: Database }) {
  const app = new Hono<Env>();

  async function deleteSandboxData(id: string) {
    await db.delete(schema.basketItems).where(eq(schema.basketItems.sandboxId, id));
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

  async function createSandbox(c: Ctx): Promise<SandboxRow> {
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
  app.use('/api/*', async (c, next) => {
    const path = c.req.path;
    if (path.startsWith('/api/sandbox') || path === '/api/health' || path.startsWith('/api/ws')) return next();
    const switches = c.get('switches');
    const sandbox = c.get('sandbox');
    if (switches['api-delay'] > 0) await sleep(switches['api-delay']);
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

  app.get('/api/health', (c) => c.json({ ok: true, runtime: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown' }));

  // ---------- Sandbox ----------

  app.get('/api/sandbox', (c) => c.json(sandboxState(c)));

  app.post('/api/sandbox', async (c) => {
    // Always a brand new sandbox, even if the caller already had one.
    await createSandbox(c);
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
