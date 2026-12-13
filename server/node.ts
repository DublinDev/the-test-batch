/**
 * Local entry point: Node, a SQLite file, and the built front end served from dist/.
 * `npm start` after `npm run build` gives you the whole site on one port, offline.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createNodeWebSocket } from '@hono/node-ws';
import BetterSqlite from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { addApiNotFound, addWebSocketRoutes, createApp, type Database, type RateLimit } from './app';
import { createPayApp } from './pay';
import * as schema from './schema';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const portFlag = process.argv.indexOf('--port');
const port = Number(portFlag > -1 ? process.argv[portFlag + 1] : process.env.PORT) || 4173;
const dbFile = process.env.DB_FILE ?? resolve(root, '.data/testbatch.sqlite');

if (dbFile !== ':memory:') mkdirSync(dirname(dbFile), { recursive: true });
const sqlite = new BetterSqlite(dbFile);
sqlite.pragma('journal_mode = WAL');
const db = drizzle(sqlite, { schema });
migrate(db, { migrationsFolder: resolve(root, 'drizzle') });

// The payment service runs on the next port up, which makes it a different origin from the shop.
const payPort = port + 1;

// Locally there are no limits, unless RATE_LIMIT is set to a number of changes allowed per minute.
// This exists so the "too many requests" answer can be tested without the hosted site.
const perMinute = Number(process.env.RATE_LIMIT) || 0;
const counts = new Map<string, { windowStart: number; used: number }>();
const rateLimit: RateLimit | undefined = perMinute
  ? async (kind, key) => {
      const now = Date.now();
      const entry = counts.get(`${kind}:${key}`);
      if (!entry || now - entry.windowStart >= 60_000) {
        counts.set(`${kind}:${key}`, { windowStart: now, used: 1 });
        return true;
      }
      entry.used += 1;
      return entry.used <= perMinute;
    }
  : undefined;

const app = createApp({ db: db as unknown as Database, payOrigin: `http://localhost:${payPort}`, rateLimit });
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });
addWebSocketRoutes(app, upgradeWebSocket);
addApiNotFound(app);

const dist = resolve(root, 'dist');
if (existsSync(resolve(dist, 'index.html'))) {
  const indexHtml = readFileSync(resolve(dist, 'index.html'), 'utf8');
  app.use('*', serveStatic({ root: dist }));
  // Any other path is a page inside the single-page app.
  app.get('*', (c) => c.html(indexHtml));
} else {
  app.get('*', (c) => c.text('The front end has not been built yet. Run "npm run build", or use "npm run dev".', 503));
}

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`The Test Batch is open at http://localhost:${port}`);
});
injectWebSocket(server);

serve({ fetch: createPayApp().fetch, port: payPort }, () => {
  console.log(`Crumb Pay (the second origin) is at http://localhost:${payPort}`);
});
