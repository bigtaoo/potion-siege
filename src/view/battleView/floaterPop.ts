// The numbers that matter more than the rest: a crit landing, or a flask hit well over the others.
// They come up gold and bigger and bounce once as they appear; the rest stay plain.

/** A crit's or a heavy hit's colour: warm gold, apart from the hurt red and the coins' yellow. */
export const CRIT = 0xffc21a;
/** How much bigger a popped number is than a plain one. */
export const POP_SIZE = 1.4;
/** Seconds a pop takes to grow to its peak. */
const GROW = 0.1;
/** How far over its size a pop swings at its peak. */
const OVER = 0.35;

/** The scale a popped number has `age` seconds after it appeared, as a share of its size: up from
 *  half to a peak over it, then settling back through one small swing. */
export function bounce(age: number): number {
  if (age < GROW) return 0.5 + (1 + OVER - 0.5) * (age / GROW);
  const t = age - GROW;
  return 1 + OVER * Math.exp(-t * 12) * Math.cos(t * 28);
}

/** The least a flask hit takes to pop among `damages`: half again the middle one (the lower of two). Nothing pops
 *  out of a single hit: it has nothing to stand over. */
export function heavyFrom(damages: readonly number[]): number {
  if (damages.length < 2) return Infinity;
  const sorted = [...damages].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] * 1.5;
}
