/**
 * Hosted entry point: Cloudflare Workers with a D1 database.
 * Static files are served by Cloudflare before this code runs; only /api/* reaches the Worker.
 */
import { drizzle } from 'drizzle-orm/d1';
import { upgradeWebSocket } from 'hono/cloudflare-workers';
import { addApiNotFound, addWebSocketRoutes, createApp, type Database, type RateLimit } from './app';
import * as schema from './schema';

interface Bindings {
  DB: D1Database;
  /** Origin of the Crumb Pay Worker. */
  PAY_ORIGIN: string;
  /** Cloudflare rate limiters, counted per visitor address. Limits are set in wrangler.jsonc. */
  SANDBOX_LIMITER?: RateLimiter;
  WRITE_LIMITER?: RateLimiter;
  TOPIC_LIMITER?: RateLimiter;
}

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

let cached: { binding: D1Database; app: ReturnType<typeof createApp> } | undefined;

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    if (!cached || cached.binding !== env.DB) {
      const rateLimit: RateLimit = async (kind, key) => {
        const limiter = kind === 'sandbox' ? env.SANDBOX_LIMITER : kind === 'topic' ? env.TOPIC_LIMITER : env.WRITE_LIMITER;
        return limiter ? (await limiter.limit({ key })).success : true;
      };
      const app = createApp({ db: drizzle(env.DB, { schema }) as unknown as Database, payOrigin: env.PAY_ORIGIN, rateLimit });
      addWebSocketRoutes(app, upgradeWebSocket);
      addApiNotFound(app);
      cached = { binding: env.DB, app };
    }
    return cached.app.fetch(request, env, ctx);
  },
};
