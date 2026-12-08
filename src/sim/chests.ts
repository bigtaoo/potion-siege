// Opening the chests a save has waiting (cardSave.ts queues them): each card drawn on its own by
// rarity odds, a rarity with no open potion passing its share down, pity on a chest's last card,
// cards past a pile's cap turned to shards, and shards buying a potion's missing cards. Loaded
// with the screens that open chests (a lazy chunk); the draws come from the save's own seed and
// chest count, so a reload never draws again.

import { cardsFor, cardsShort, RARITIES, RARITY, type Rarity } from './cards';
import { cardSeed, type ChestId, type PendingChest } from './cardSave';
import { heroCost, heroUnlocked } from './roster';
import type { MetaSave } from './metaSchema';
import { Rng } from './rng';
import { BALANCE, HERO_KINDS, LINEUP, zeroByKind, type HeroKind } from './types';

/** One opened chest, for the show: cards into each pile, cards turned to shards, and the pity that fired. */
export interface ChestOpen {
  id: ChestId;
  cards: Record<HeroKind, number>;
  /** Cards drawn past a pile's cap (or for a potion at the top), by potion. */
  burst: Record<HeroKind, number>;
  shards: number;
  pity: Rarity | null;
}

/** Open potions of a rarity. */
export function openOf(m: MetaSave, r: Rarity): HeroKind[] {
  return HERO_KINDS.filter((k) => RARITY[k] === r && heroUnlocked(m, k));
}

/** Whether a chest counts towards pity: every one but the pouch and the fixed first chest. */
export function countsPity(id: ChestId): boolean {
  return id !== 'pouch' && id !== 'starter';
}

/** A chest's odds as they stand: a rarity with no open potion passes its share to the next lower one. */
export function oddsNow(m: MetaSave, id: Exclude<ChestId, 'starter'>): number[] {
  const out = [...BALANCE.cards.chests[id].odds];
  for (let i = out.length - 1; i > 0; i--)
    if (openOf(m, RARITIES[i]).length === 0) {
      out[i - 1] += out[i];
      out[i] = 0;
    }
  return out;
}

/** Chests to open (wood and up) until the epic and the legendary pity fire; null while a rarity has nothing open. */
export function pityLeft(m: MetaSave): { epic: number | null; legendary: number | null } {
  const P = BALANCE.cards.pity;
  const c = m.cards;
  return {
    epic: openOf(m, 'epic').length ? Math.max(1, P.epic - c.sinceEpic) : null,
    legendary: openOf(m, 'legendary').length ? Math.max(1, P.legendary - c.sinceLeg) : null,
  };
}

/** Most cards `kind`'s pile takes from a chest: what its next `capLevels` levels cost. */
export function pileCap(m: MetaSave, kind: HeroKind): number {
  let n = 0;
  const L = m.heroes[kind];
  for (let l = L; l < L + BALANCE.cards.capLevels && heroCost(l) !== null; l++) n += cardsFor(kind, l);
  return n;
}

function give(m: MetaSave, o: ChestOpen, k: HeroKind): void {
  if (m.cards.pile[k] >= pileCap(m, k)) {
    const s = BALANCE.cards.tiers[RARITY[k]].shard;
    m.cards.shards += s;
    o.shards += s;
    o.burst[k]++;
  } else {
    m.cards.pile[k]++;
    o.cards[k]++;
  }
}

function rarityOf(odds: number[], x: number): Rarity {
  let last: Rarity = 'common';
  for (let j = 0; j < odds.length; j++) {
    if (odds[j] > 0) last = RARITIES[j];
    x -= odds[j];
    if (x < 0 && odds[j] > 0) return RARITIES[j];
  }
  return last;
}

/** Opens one chest of `n` cards now, its draws seeded by the save's seed and chest count. */
export function openChest(m: MetaSave, id: ChestId, n: number): ChestOpen {
  const c = m.cards;
  if (c.seed === 0) c.seed = cardSeed(m);
  const o: ChestOpen = { id, cards: zeroByKind(), burst: zeroByKind(), shards: 0, pity: null };
  if (id === 'starter') {
    // its cards went into the piles when it was earned (cardSave.ts grantStarter): only the show is left
    for (const k of LINEUP) o.cards[k] = n;
    return o;
  }
  c.n++;
  const rng = new Rng((c.seed ^ Math.imul(c.n, 0x9e3779b1)) >>> 0);
  const odds = oddsNow(m, id);
  const total = odds.reduce((a, b) => a + b, 0);
  const pity = countsPity(id);
  const P = BALANCE.cards.pity;
  let epic = false;
  let leg = false;
  for (let i = 0; i < n; i++) {
    let r = rarityOf(odds, rng.next() * total);
    // pity lifts a chest's last card, never lowers it
    if (pity && i === n - 1 && !leg && r !== 'legendary' && c.sinceLeg + 1 >= P.legendary && openOf(m, 'legendary').length) o.pity = r = 'legendary';
    else if (pity && i === n - 1 && !epic && !leg && (r === 'common' || r === 'rare') && c.sinceEpic + 1 >= P.epic && openOf(m, 'epic').length)
      o.pity = r = 'epic';
    if (r === 'legendary') leg = true;
    if (r === 'epic') epic = true;
    give(m, o, rng.pick(openOf(m, r)));
  }
  if (pity) {
    // a count stands still while its rarity has nothing open, so unlocking one gives no free card
    if (openOf(m, 'epic').length) c.sinceEpic = epic || leg ? 0 : c.sinceEpic + 1;
    if (openOf(m, 'legendary').length) c.sinceLeg = leg ? 0 : c.sinceLeg + 1;
  }
  return o;
}

/** Opens every chest waiting, oldest first. */
export function openPending(m: MetaSave): ChestOpen[] {
  const q: PendingChest[] = m.cards.pending.splice(0);
  return q.map((p) => openChest(m, p.id, p.n));
}

/** Shards that would buy the cards `kind` is short of for its next level; 0 when none is missing. */
export function fillPrice(m: MetaSave, kind: HeroKind): number {
  return cardsShort(m, kind) * BALANCE.cards.tiers[RARITY[kind]].price;
}

/** Buys the cards `kind` is short of for its next level with shards; false (nothing spent) when shards do not cover them. */
export function fillFromShards(m: MetaSave, kind: HeroKind): boolean {
  const price = fillPrice(m, kind);
  if (price === 0 || price > m.cards.shards || !heroUnlocked(m, kind) || heroCost(m.heroes[kind]) === null) return false;
  m.cards.shards -= price;
  m.cards.pile[kind] += cardsShort(m, kind);
  return true;
}
