/**
 * Stock levels. Nothing is stored: the number on the shelf is worked out from the bake and the time,
 * and it moves every ten minutes. Everyone sees the same number at the same moment, and nobody can set it.
 *
 * That is deliberate. A test cannot know what the real answer will be, and the real answer is never zero,
 * because the bakery restocks before a shelf is empty. To see "Only 1 left" or "Out of stock" on demand,
 * a test answers the request itself with page.route(). See examples/mock-the-stock.
 */
import type { StockLevel } from '../shared/types';

const SLOT_MS = 10 * 60 * 1000;
const FULL_SHELF = 24;

function scramble(n: number): number {
  let t = (n * 0x9e3779b1 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/** Between 1 and 24, different for each bake, and different again in the next ten minutes. */
export function stockFor(bake: { id: number; slug: string }, now = Date.now()): StockLevel {
  const slot = Math.floor(now / SLOT_MS);
  return {
    slug: bake.slug,
    available: 1 + (scramble(slot * 31 + bake.id) % FULL_SHELF),
    checkedAt: new Date(now).toISOString(),
  };
}
