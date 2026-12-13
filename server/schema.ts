/**
 * Everything mutable belongs to a sandbox. The same schema runs on a SQLite file locally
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
