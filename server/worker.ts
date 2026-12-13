/**
 * Hosted entry point: Cloudflare Workers with a D1 database.
 * Static files are served by Cloudflare before this code runs; only /api/* reaches the Worker.
 */
import { drizzle } from 'drizzle-orm/d1';
import { upgradeWebSocket } from 'hono/cloudflare-workers';
import { addApiNotFound, addWebSocketRoutes, createApp, type Database } from './app';
import * as schema from './schema';

interface Bindings {
  DB: D1Database;
}

let cached: { binding: D1Database; app: ReturnType<typeof createApp> } | undefined;

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    if (!cached || cached.binding !== env.DB) {
      const app = createApp({ db: drizzle(env.DB, { schema }) as unknown as Database });
      addWebSocketRoutes(app, upgradeWebSocket);
      addApiNotFound(app);
      cached = { binding: env.DB, app };
    }
    return cached.app.fetch(request, env, ctx);
  },
};
