// The save's runes (S19, ref/design/s19-runes.md): the bag, the three slots of each potion, the
// drops earned and not rolled yet, the dice's seed and today's endless drops. A rune is one
// number, its kind × 4 + its tier. Drops are only queued here when a challenge attempt or an
// endless run is booked; rolling them, refining, dismantling and the show are a lazy chunk
// (runeRoll.ts, game/runeFlow.ts), and so are the kinds' names (runeCodes.ts), so earning one costs the
// main chunk nothing more than this file.

import { int } from './parse';
import { HERO_KINDS, type HeroKind } from './types';

/** Common, rare, epic, legendary: the card tiers (S17). */
export const RUNE_TIERS = 4;
export const RUNE_SLOTS = 3;
/** Runes the bag holds, those on potions not counted. */
export const BAG_MAX = 60;
/** Drops waiting to be rolled a save keeps at most. */
const PENDING_MAX = 32;
/** Endless drops a day. */
export const ENDLESS_RUNES_A_DAY = 4;
/** Endless floors a drop is every. */
export const ENDLESS_RUNE_EVERY = 10;

export interface RuneSave {
  /** Runes held and not on a potion, oldest first. */
  bag: number[];
  /** Each potion's runes, at most three, no kind twice. */
  on: Partial<Record<HeroKind, number[]>>;
  /** Drops not rolled yet: each one's odds row (runeRoll.ts), 0 the poorest. */
  pending: number[];
  /** The dice's seed (0 until the first roll sets it) and the runes rolled so far. */
  seed: number;
  n: number;
  /** The day `endless` counts the endless drops of. */
  day: string;
  endless: number;
  /** A rune has been held: the potion panel's rune button shows from then on. */
  seen: boolean;
}

export function newRunes(): RuneSave {
  return { bag: [], on: {}, pending: [], seed: 0, n: 0, day: '', endless: 0, seen: false };
}

/** Runes there are, kinds × tiers (runeCodes.ts): a number here so parsing needs none of the kinds' names. */
export const RUNE_CODES = 24;
const isRune = (r: unknown): r is number => Number.isInteger(r) && (r as number) >= 0 && (r as number) < RUNE_CODES;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Reads the stored runes: a broken field is an empty one, a broken rune is dropped alone. */
export function parseRunes(v: unknown): RuneSave {
  const out = newRunes();
  const d = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  out.bag = list(d.bag).filter(isRune).slice(0, BAG_MAX);
  const on = (d.on ?? {}) as Record<string, unknown>;
  for (const k of HERO_KINDS) {
    const kept: number[] = [];
    // at most three, no kind twice (a code's kind is its number over the four tiers)
    for (const r of list(on[k])) if (isRune(r) && kept.length < RUNE_SLOTS && !kept.some((x) => x >> 2 === r >> 2)) kept.push(r);
    if (kept.length) out.on[k] = kept;
  }
  out.pending = list(d.pending).filter((p): p is number => isRune(p) && p < RUNE_TIERS).slice(0, PENDING_MAX);
  out.seed = int(d.seed, 0, 0xffffffff, 0);
  out.n = int(d.n, 0, Number.MAX_SAFE_INTEGER, 0);
  if (typeof d.day === 'string') out.day = d.day;
  out.endless = int(d.endless, 0, ENDLESS_RUNES_A_DAY, 0);
  out.seen = d.seen === true;
  return out;
}

/** Queues a drop of odds row `row` to roll on the home screen. */
export function queueRune(s: RuneSave, row: number): void {
  if (s.pending.length < PENDING_MAX) s.pending.push(Math.min(RUNE_TIERS - 1, Math.max(0, row)));
}

/** An endless run on `today` that got from floor `from` (0, or where it stood before a revive) to
 *  `to`: a drop for each tenth floor it passed, at most four a day, its odds by the floor. */
export function queueEndlessRunes(s: RuneSave, today: string, from: number, to: number): number {
  if (s.day !== today) {
    s.day = today;
    s.endless = 0;
  }
  let n = 0;
  for (let f = (Math.floor(from / ENDLESS_RUNE_EVERY) + 1) * ENDLESS_RUNE_EVERY; f <= to && s.endless < ENDLESS_RUNES_A_DAY; f += ENDLESS_RUNE_EVERY) {
    queueRune(s, f / ENDLESS_RUNE_EVERY - 1);
    s.endless++;
    n++;
  }
  return n;
}

/** The runes on the lineup's potions, for the battle's setup (none: left out). */
export function battleRunes(s: RuneSave, lineup: readonly HeroKind[]): Partial<Record<HeroKind, number[]>> | undefined {
  const out: Partial<Record<HeroKind, number[]>> = {};
  for (const k of lineup) {
    const on = s.on[k];
    if (on && on.length) out[k] = on.slice();
  }
  return Object.keys(out).length ? out : undefined;
}
