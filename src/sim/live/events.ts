// Limited-time events in the game (§2): which of the signed table's events show and in what
// phase, the coins a run earns (the first paidRuns runs of each event day), the shop, and the end,
// which turns the coins left into crystals once. Everything is kept by event id, never by date,
// so a clock set back reopens nothing (§5.1). The rules for one event are the server's own.

import { cleanEvents, spanOf, type LiveEvent, type ShopLine } from '../../../server/eventKeys.mjs';
import { DAY_MS } from './liveTime';

export type { LiveEvent, ShopLine };
export { spanOf };
/** Before the preview, coming, playing, shop only, past the shop. */
export type Phase = 'later' | 'soon' | 'live' | 'claim' | 'over';

/** One event's record in the save. */
export interface EvRec {
  coins: number;
  /** Times each shop line was bought, by index. */
  buy: number[];
  /** The event day `runs` counts for (0 on `from`'s day); only moves forward. */
  day: number;
  /** Runs that paid coins on `day`. */
  runs: number;
  /** The best result, for show only. */
  best: number;
  /** When its shop closes, UTC ms, kept from the table the first run saw: so it ends on time on a
   *  launch with no table in hand. */
  closes: number;
  /** The coins left were turned into crystals: the event is over for this save. */
  done?: true;
}

/** Coins left over buy crystals at this rate when an event ends. */
export const COINS_PER_CRYSTAL = 2;

export const newRec = (e: LiveEvent): EvRec => ({ coins: 0, buy: [], day: 0, runs: 0, best: 0, closes: spanOf(e).closes });

export function phaseOf(e: LiveEvent, now: number): Phase {
  const s = spanOf(e);
  if (now < s.shown) return 'later';
  if (now < s.from) return 'soon';
  if (now < s.to) return 'live';
  return now < s.closes ? 'claim' : 'over';
}

/** The event day at `now`: 0 from `from` for a day, then 1 and on. */
export const dayOf = (e: LiveEvent, now: number): number => Math.max(0, Math.floor((now - spanOf(e).from) / DAY_MS));

/** The events of a table (the raw `events` list) as the rules take them; one a rule refuses is
 *  left out, the rest stay. */
export const tableEvents = (raw: unknown): LiveEvent[] => (raw === undefined ? [] : cleanEvents(raw).events);

/** The events to show at `now`: not before their preview, not past their shop, not ended for
 *  this save (an id once ended stays ended, even when a later table carries it again). */
export function shownEvents(
  events: readonly LiveEvent[],
  ev: Record<string, EvRec>,
  old: readonly string[],
  now: number,
): { event: LiveEvent; phase: Phase }[] {
  return events
    .filter((e) => !ev[e.id]?.done && !old.includes(e.id))
    .map((event) => ({ event, phase: phaseOf(event, now) }))
    .filter((s) => s.phase !== 'later' && s.phase !== 'over')
    .sort((a, b) => spanOf(a.event).from - spanOf(b.event).from);
}

/** Whether a run of `e` can start: while it plays, for a save past its first stages. */
export const canPlay = (e: LiveEvent, now: number, cleared: number): boolean => phaseOf(e, now) === 'live' && cleared >= e.minCleared;

/** What an event battle came to: waves cleared, tower floors, bosses killed, and the win. */
export interface EventResult {
  won: boolean;
  waves: number;
  floors: number;
  bosses: number;
}

/** The coins a paying run of `e` earns. */
export function runCoins(e: LiveEvent, r: EventResult): number {
  const k = e.earn;
  const clear = r.won ? (k.clear ?? 0) : 0;
  if (e.kind === 'lineup') return Math.max(0, r.waves) * k.perWave + clear;
  if (e.kind === 'tower') return Math.max(0, r.floors) * k.perFloor;
  return Math.max(0, r.bosses) * k.perBoss + clear;
}

/** A run's score for `best`: floors in the tower, waves otherwise. */
const scoreOf = (e: LiveEvent, r: EventResult) => (e.kind === 'tower' ? r.floors : r.waves);

/** Runs that pay coins left today (event day by the effective time). */
export function paidLeft(e: LiveEvent, rec: EvRec | undefined, now: number): number {
  const day = dayOf(e, now);
  const runs = rec && rec.day >= day ? rec.runs : 0;
  return Math.max(0, e.earn.paidRuns - runs);
}

/** The record after a finished run at `now`, and the coins it paid (0 past today's paid runs,
 *  or once the event stopped playing). The day only moves forward, so a clock set back after
 *  today's runs does not pay them again. */
export function afterRun(e: LiveEvent, rec: EvRec, r: EventResult, now: number): { rec: EvRec; coins: number } {
  const day = Math.max(rec.day, dayOf(e, now));
  const runs = day === rec.day ? rec.runs : 0;
  const pays = phaseOf(e, now) === 'live' && !rec.done && runs < e.earn.paidRuns;
  const coins = pays ? runCoins(e, r) : 0;
  const best = Math.max(rec.best, scoreOf(e, r));
  return { rec: { ...rec, day, runs: pays ? runs + 1 : runs, coins: rec.coins + coins, best }, coins };
}

/** Buys shop line `i` of `e` at `now`: the record after it and the line bought, or why not. */
export function buyLine(e: LiveEvent, rec: EvRec, i: number, now: number): { rec: EvRec; line: ShopLine } | { why: 'closed' | 'sold' | 'coins' | 'item' } {
  const line = e.shop[i];
  if (!line) return { why: 'item' };
  const phase = phaseOf(e, now);
  if (rec.done || (phase !== 'live' && phase !== 'claim')) return { why: 'closed' };
  const bought = rec.buy[i] ?? 0;
  if (bought >= line.limit) return { why: 'sold' };
  if (rec.coins < line.price) return { why: 'coins' };
  const buy = e.shop.map((_, j) => rec.buy[j] ?? 0);
  buy[i] = bought + 1;
  return { rec: { ...rec, coins: rec.coins - line.price, buy }, line };
}

/** An event ended: its id, the coins it had left and the crystals they turned into. */
export interface Ended {
  id: string;
  coins: number;
  crystals: number;
}

/** The records after ending every event whose shop closed by `now`, or that is gone from the
 *  table in hand (the owner ended it, or the server answered 204; `events` null: no table known
 *  this launch, so nothing ends for being absent): each record not ended yet turns its coins into
 *  crystals, once (`done`), and keeps what it bought. */
export function endEvents(events: readonly LiveEvent[] | null, ev: Record<string, EvRec>, now: number): { ev: Record<string, EvRec>; ended: Ended[] } {
  const out: Record<string, EvRec> = { ...ev };
  const ended: Ended[] = [];
  for (const [id, rec] of Object.entries(ev)) {
    if (rec.done) continue;
    const e = events?.find((x) => x.id === id);
    const gone = e ? phaseOf(e, now) === 'over' : events !== null;
    if (!gone && now < rec.closes) continue;
    ended.push({ id, coins: rec.coins, crystals: Math.floor(rec.coins / COINS_PER_CRYSTAL) });
    out[id] = { ...rec, coins: 0, done: true };
  }
  return { ev: out, ended };
}
