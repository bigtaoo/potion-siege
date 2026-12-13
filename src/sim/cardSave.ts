// The save's potion cards (save v3): each potion's pile, the shards, the pity counts, the seed the
// draws come from and the chests earned but not opened yet. Chests are queued here when a battle
// or a claim earns them, and opened by chests.ts (a lazy chunk) once the home screen has no other
// show up (game/chestFlow.ts), so earning one costs the main chunk nothing more than this file.

import { cardsFor } from './cards';
import { hash } from './rng';
import { int } from './parse';
import type { MetaSave } from './metaSchema';
import { BALANCE, HERO_KINDS, LINEUP, zeroByKind, type HeroKind } from './types';

export const CHEST_IDS = ['pouch', 'wood', 'silver', 'gold', 'chapter', 'starter'] as const;
export type ChestId = (typeof CHEST_IDS)[number];

/** A chest earned and not opened yet: which one, and its cards (a pouch's grow with the stage). */
export interface PendingChest {
  id: ChestId;
  n: number;
}

export interface CardSave {
  /** Cards each potion holds towards its next levels. */
  pile: Record<HeroKind, number>;
  /** Shards from cards past a pile's cap; they buy a potion's missing cards (chests.ts). */
  shards: number;
  /** Chests (wood and up) opened since the last epic or legendary card, and since the last legendary. */
  sinceEpic: number;
  sinceLeg: number;
  /** The draws' seed (0 until the first chest sets it) and the chests opened so far. */
  seed: number;
  n: number;
  /** Chests earned and not opened yet, oldest first; pouches add up in one. */
  pending: PendingChest[];
  /** The day the shop's ad chest was last opened. */
  adDay: string;
  /** The starter's cards are given (once a save's life: a rebrew does not give them again). */
  starter: boolean;
  /** Cards each potion's levels took from its pile this climb: what a rebrew gives back (rebrew.ts). */
  paid: Record<HeroKind, number>;
}

/** Pending chests a save keeps at most (pouches share one, so only a long absence reaches it). */
const PENDING_MAX = 64;

export function newCardSave(): CardSave {
  return { pile: zeroByKind(), shards: 0, sinceEpic: 0, sinceLeg: 0, seed: 0, n: 0, pending: [], adDay: '', starter: false, paid: zeroByKind() };
}

/** What a save from before cards starts with: every open potion below the top gets the cards for
 *  its next level, so the first upgrade after the update can be bought as before. Those stand in
 *  for the starter's; the levels it already has took no cards, so a rebrew gives none back. */
export function migrateCards(m: MetaSave, unlocked: (k: HeroKind) => boolean): CardSave {
  const out = newCardSave();
  for (const k of HERO_KINDS) if (unlocked(k)) out.pile[k] = cardsFor(k, m.heroes[k]);
  out.seed = cardSeed(m);
  out.starter = true;
  return out;
}

/** A seed from what the save has done, never 0, for a save with no seed of its own yet. */
export function cardSeed(m: MetaSave): number {
  return hash(`${m.runs}:${m.cleared}:${m.bestWave}:${m.crystals}`) || 1;
}

/** The save version that brought the cards (S17). */
export const CARDS_VERSION = 3;

/** Reads the stored cards; `version` is the one the save was written with (0 for none). A save
 *  from before cards that has played gets the migration; a fresh one starts empty, and so does a
 *  save written since cards whose field is missing or broken: its migration and starter were
 *  given when it was first read or played, and are not given again. */
export function parseCards(v: unknown, m: MetaSave, unlocked: (k: HeroKind) => boolean, version: number): CardSave {
  if (!v || typeof v !== 'object' || Array.isArray(v)) {
    if (version < CARDS_VERSION) return m.runs > 0 ? migrateCards(m, unlocked) : newCardSave();
    // every save that has played had the starter after its first battle (stage 1, won or lost)
    return { ...newCardSave(), starter: m.runs > 0 };
  }
  const d = v as Record<string, unknown>;
  const out = newCardSave();
  const pile = (d.pile ?? {}) as Record<string, unknown>;
  const paid = (d.paid ?? {}) as Record<string, unknown>;
  for (const k of HERO_KINDS) {
    out.pile[k] = int(pile[k], 0, 1e6, 0);
    out.paid[k] = int(paid[k], 0, 1e6, 0);
  }
  out.shards = int(d.shards, 0, 1e9, 0);
  out.sinceEpic = int(d.sinceEpic, 0, 1e6, 0);
  out.sinceLeg = int(d.sinceLeg, 0, 1e6, 0);
  out.seed = int(d.seed, 0, 0xffffffff, 0);
  out.n = int(d.n, 0, Number.MAX_SAFE_INTEGER, 0);
  const pending = Array.isArray(d.pending) ? d.pending : [];
  for (const p of pending.slice(0, PENDING_MAX)) {
    const c = (p ?? {}) as Record<string, unknown>;
    const id = CHEST_IDS.find((x) => x === c.id);
    const n = int(c.n, 0, 1000, 0);
    if (id && n > 0) out.pending.push({ id, n });
  }
  if (typeof d.adDay === 'string') out.adDay = d.adDay;
  // stored before the flag: a save past stage 1 has had its starter
  out.starter = typeof d.starter === 'boolean' ? d.starter : m.cleared > 0;
  return out;
}

/** Cards in a chest: a pouch's grow by one every `pouchStep` stages; the starter's are fixed per potion. */
export function chestCards(id: ChestId, stage = 1): number {
  const C = BALANCE.cards;
  if (id === 'starter') return C.starter;
  const n = C.chests[id].cards;
  return id === 'pouch' ? n + Math.floor((Math.max(1, stage) - 1) / C.pouchStep) : n;
}

/** Queues a chest to open later (chests.ts); a pouch adds to one already waiting. */
export function queueChest(m: MetaSave, id: ChestId, n = chestCards(id)): void {
  if (n <= 0) return;
  const q = m.cards.pending;
  const pouch = id === 'pouch' ? q.find((p) => p.id === 'pouch') : undefined;
  if (pouch) pouch.n += n;
  else if (q.length < PENDING_MAX) q.push({ id, n });
}

/** The first battle's chest, won or lost (a loss on stage 1 still leaves levels to buy): the same
 *  few cards for each of the starting four, in their piles at once (the guide's three upgrades
 *  count on them); only its show waits. Once a save's life; false when it was given before. */
export function grantStarter(m: MetaSave): boolean {
  if (m.cards.starter) return false;
  m.cards.starter = true;
  const n = chestCards('starter');
  for (const k of LINEUP) m.cards.pile[k] += n;
  queueChest(m, 'starter', n);
  return true;
}
