// Rolling the runes a save has earned, and what the rune panel does with them (S19,
// ref/design/s19-runes.md §四-§六): a drop's tier by its odds row (the pouch, silver, gold and
// chapter chests' rarity odds, S17), its kind evenly among the six; refining a rune a tier up for
// shards, dismantling one for shards, and putting runes on a potion and taking them off.
// A lazy chunk (game/runeFlow.ts, view/home/runePanel.ts): the main chunk only queues drops.

import type { MetaSave } from './metaSchema';
import { Rng, hash } from './rng';
import { BAG_MAX, RUNE_SLOTS, RUNE_TIERS, type RuneSave } from './runeSave';
import { RUNE_KINDS, runeKind, runeOf, runeTier } from './runeCodes';
import { BALANCE, type HeroKind } from './types';

/** Each drop row's chest, whose rarity odds its tier is rolled by. */
const ROWS = ['pouch', 'silver', 'gold', 'chapter'] as const;
/** The odds of each row, in percent by tier (shown in the panel: no pity). */
export const RUNE_ODDS: readonly (readonly number[])[] = ROWS.map((r) => BALANCE.cards.chests[r].odds);
/** Shards to refine a rune of each tier up one (legendary is the top). */
export const REFINE_COST = [30, 90, 270] as const;
/** Shards a dismantled rune of each tier gives. */
export const DISMANTLE_GIVES = [5, 15, 45, 135] as const;

/** One rolled drop: the rune, and whether a full bag dismantled one (`gone`, for `shards`). */
export interface RuneDrop {
  rune: number;
  row: number;
  gone?: number;
  shards?: number;
}

function roll(s: RuneSave, m: MetaSave, row: number): number {
  if (s.seed === 0) s.seed = hash(`runes:${m.runs}:${m.bestWave}:${m.crystals}`) || 1;
  const rng = new Rng((s.seed ^ Math.imul(++s.n, 0x9e3779b1)) >>> 0);
  let at = rng.next() * 100;
  let tier = 0;
  const odds = RUNE_ODDS[row];
  while (tier < RUNE_TIERS - 1 && at >= odds[tier]) at -= odds[tier++];
  return runeOf(rng.int(RUNE_KINDS.length), tier);
}

/** Puts `rune` in the bag; a full bag dismantles its oldest common (the new rune if it is one,
 *  or if the bag holds none), for its shards. */
function bag(m: MetaSave, drop: RuneDrop): void {
  const s = m.runes;
  if (s.bag.length < BAG_MAX) {
    s.bag.push(drop.rune);
    return;
  }
  const old = runeTier(drop.rune) === 0 ? -1 : s.bag.findIndex((r) => runeTier(r) === 0);
  const gone = old < 0 ? drop.rune : s.bag.splice(old, 1)[0];
  if (old >= 0) s.bag.push(drop.rune);
  drop.gone = gone;
  drop.shards = DISMANTLE_GIVES[runeTier(gone)];
  m.cards.shards += drop.shards;
}

/** Rolls every drop waiting, in the order earned, into the bag. */
export function rollPending(m: MetaSave): RuneDrop[] {
  const s = m.runes;
  const out: RuneDrop[] = [];
  for (const row of s.pending.splice(0)) {
    const drop: RuneDrop = { rune: roll(s, m, row), row };
    bag(m, drop);
    out.push(drop);
  }
  if (out.length) s.seen = true;
  return out;
}

/** Where a rune is: in the bag at `i`, or on potion `kind` at slot `i`. */
export interface RuneAt {
  kind?: HeroKind;
  i: number;
}

const listOf = (s: RuneSave, at: RuneAt): number[] | undefined => (at.kind ? s.on[at.kind] : s.bag);

/** The rune at `at`, or undefined. */
export function runeAt(s: RuneSave, at: RuneAt): number | undefined {
  return listOf(s, at)?.[at.i];
}

/** What refining the rune at `at` costs; null at the top tier or with nothing there. */
export function refineCost(s: RuneSave, at: RuneAt): number | null {
  const r = runeAt(s, at);
  return r === undefined || runeTier(r) >= RUNE_TIERS - 1 ? null : REFINE_COST[runeTier(r)];
}

/** Refines the rune at `at` a tier up for its shards; false if it cannot. */
export function refine(m: MetaSave, at: RuneAt): boolean {
  const cost = refineCost(m.runes, at);
  if (cost === null || m.cards.shards < cost) return false;
  m.cards.shards -= cost;
  listOf(m.runes, at)![at.i]++;
  return true;
}

/** Dismantles the bag's rune at `i` for shards: what it gave, 0 with none there. */
export function dismantle(m: MetaSave, i: number): number {
  const r = m.runes.bag[i];
  if (r === undefined) return 0;
  m.runes.bag.splice(i, 1);
  m.cards.shards += DISMANTLE_GIVES[runeTier(r)];
  return DISMANTLE_GIVES[runeTier(r)];
}

/** Puts the bag's rune at `i` on `kind`: in place of the one of its kind already on it, else in a
 *  free slot; a rune taken off goes back to the bag. False if the potion is full. */
export function equip(s: RuneSave, kind: HeroKind, i: number): boolean {
  const r = s.bag[i];
  if (r === undefined) return false;
  const on = (s.on[kind] ??= []);
  const same = on.findIndex((x) => runeKind(x) === runeKind(r));
  if (same < 0 && on.length >= RUNE_SLOTS) return false;
  s.bag.splice(i, 1);
  if (same >= 0) s.bag.push(on.splice(same, 1, r)[0]);
  else on.push(r);
  return true;
}

/** Takes the rune in `kind`'s slot `i` off, back to the bag; false with none there or the bag full. */
export function unequip(s: RuneSave, kind: HeroKind, i: number): boolean {
  const on = s.on[kind];
  if (!on || on[i] === undefined || s.bag.length >= BAG_MAX) return false;
  s.bag.push(on.splice(i, 1)[0]);
  if (!on.length) delete s.on[kind];
  return true;
}
