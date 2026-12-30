/**
 * Everything mutable belongs to a sandbox, except topic requests. The same schema runs on a SQLite file locally
 * and on Cloudflare D1 when hosted.
 */
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const sandboxes = sqliteTable(
  'sandboxes',
  {
    id: text('id').primaryKey(),
    createdAt: integer('created_at').notNull(),
    lastUsedAt: integer('last_used_at').notNull(),
    /** JSON of the switches that differ from the defaults. */
    switches: text('switches').notNull().default('{}'),
    /** Counts API calls while the failure switch is on, so the failure pattern is repeatable. */
    chaosCounter: integer('chaos_counter').notNull().default(0),
    /** Which attempt of a test this sandbox belongs to: 0 for the first run, 1 for the first retry. Set when the sandbox is created. */
    attempt: integer('attempt').notNull().default(0),
  },
  (t) => [index('sandboxes_last_used_idx').on(t.lastUsedAt)],
);

export const sessions = sqliteTable(
  'sessions',
  {
    token: text('token').primaryKey(),
    sandboxId: text('sandbox_id').notNull(),
    userId: text('user_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('sessions_sandbox_idx').on(t.sandboxId)],
);

export const basketItems = sqliteTable(
  'basket_items',
  {
    id: text('id').primaryKey(),
    sandboxId: text('sandbox_id').notNull(),
    /** A user id, or "guest" for a visitor who is not signed in. */
    owner: text('owner').notNull(),
    bakeId: integer('bake_id').notNull(),
    optionId: text('option_id').notNull(),
    quantity: integer('quantity').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('basket_items_sandbox_idx').on(t.sandboxId, t.owner)],
);

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    sandboxId: text('sandbox_id').notNull(),
    owner: text('owner').notNull(),
    number: text('number').notNull(),
    status: text('status').notNull(),
    createdAt: integer('created_at').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    cakeMessage: text('cake_message').notNull(),
    shop: text('shop').notNull(),
    date: text('date').notNull(),
    time: text('time').notNull(),
    /** JSON copy of the basket lines at the moment of ordering. */
    items: text('items').notNull(),
    totalCents: integer('total_cents').notNull(),
    paymentToken: text('payment_token').notNull(),
    cardLast4: text('card_last4').notNull(),
  },
  (t) => [index('orders_sandbox_idx').on(t.sandboxId, t.owner)],
);

/** The fake mailbox. Nothing is ever sent to a real address. */
export const emails = sqliteTable(
  'emails',
  {
    id: text('id').primaryKey(),
    sandboxId: text('sandbox_id').notNull(),
    toAddress: text('to_address').notNull(),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('emails_sandbox_idx').on(t.sandboxId)],
);

/**
 * Films that visitors to /learning/aviation have asked for. This is the one table that is real rather than part of the
 * demo: it has no sandbox, it is never cleaned up, and no endpoint reads it back. "npm run topic-requests" lists it.
 */
export const topicRequests = sqliteTable(
  'topic_requests',
  {
    id: text('id').primaryKey(),
    topic: text('topic').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('topic_requests_created_idx').on(t.createdAt)],
);
