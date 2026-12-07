// Picks over anything that draws integers in [0, n): the battle's Prng dice, and the meta Rng's
// sample (challenge, daily tasks) is this one too; each draws from its own stream as before.

/** A source of uniform integers in [0, n). */
export interface IntDice {
  int(n: number): number;
}

/** One of `items`, uniformly; undefined for none. */
export function pick<T>(rng: IntDice, items: readonly T[]): T {
  return items[items.length > 0 ? rng.int(items.length) : 0];
}

/** k distinct items, in random order. */
export function sample<T>(rng: IntDice, items: readonly T[], k: number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < k && pool.length > 0) out.push(pool.splice(rng.int(pool.length), 1)[0]);
  return out;
}
