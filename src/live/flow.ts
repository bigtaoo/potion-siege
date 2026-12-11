// The live chunk's bookkeeping, apart from its panels: what happens when the home screen opens
// (time moves on, ended events turn their coins into crystals, the pass unlocks or rolls into a
// new season), after an event battle, on buying from an event shop and on claiming a pass level.
// The main chunk hands it a LiveHost (the save, the remote table, the clock, the counters); each
// step reads the record, writes it back once, and hands out through `grant`.

import type { ServerClock } from '../sim/live/liveTime';
import { effectiveNow, nextHw, serverNow } from '../sim/live/liveTime';
import {
  afterRun, buyLine, endEvents, newRec, shownEvents, tableEvents,
  type Ended, type EventResult, type EvRec, type LiveEvent, type Phase, type ShopLine,
} from '../sim/live/events';
import { parseLive, trimLive, type LiveSave } from '../sim/live/liveSave';
import {
  claimable, claimAll, claimLevel, doneQuests, levelOf, newPass, passXp, rollSeason, UNLOCK_CLEARED,
  type Counters, type PassReward, type PassSave,
} from '../sim/live/pass';
import { seasonOf } from '../sim/live/season';

/** What the main chunk lends the live chunk. */
export interface LiveHost {
  /** The save's `live` field as stored (parsed here). */
  live(): unknown;
  /** Stores `live` in the save and saves. */
  setLive(live: LiveSave): void;
  /** The device clock, UTC ms. */
  device(): number;
  /** performance.now(), for the server clock. */
  perf(): number;
  /** The best server time this launch has, if any (src/live/serverTime.ts). */
  clock(): ServerClock | undefined;
  /** The remote table's events as stored, and whether the table is fresh (fetched this launch, or cleared). */
  table(): { events: unknown; fresh: boolean };
  /** Stages cleared. */
  cleared(): number;
  /** The pass's counters (pass.json's quest counters and xp sources), but liveRuns. */
  counters(): Counters;
  /** Whether the pass shows (the table's flags.pass is not false). */
  passOn(): boolean;
  /** Hands out a reward: crystals, shards, or one chest queued for the home screen. */
  grant(r: PassReward): void;
  /** The paid track's price where the host sells it (S21; the shop chunk), or null. */
  passPrice?(): Promise<string | null>;
  /** Buys the paid track (S21): the note to show after it, or null. */
  buyPass?(): Promise<string | null>;
  /** An analytics event. */
  track(name: string, props: Record<string, string | number | boolean>): void;
}

/** What the home screen shows of it. */
export interface LiveHome {
  now: number;
  events: { e: LiveEvent; phase: Phase; rec?: EvRec }[];
  /** The pass, when unlocked and shown. */
  pass?: { pass: PassSave; xp: number; level: number; claimable: number };
  /** Events ended this time, their coins turned into crystals. */
  ended: Ended[];
  /** The season that just ended, and what it handed out. */
  rolled?: { season: number; rewards: PassReward[] };
}

/** The effective time and the record with its high-water mark moved to it. */
export function nowOf(h: LiveHost, live: LiveSave = parseLive(h.live())): { now: number; live: LiveSave } {
  const clock = h.clock();
  const now = effectiveNow(h.device(), live.hw, clock, h.perf());
  const server = clock ? serverNow(clock, h.perf()) : undefined;
  return { now, live: { ...live, hw: nextHw(live.hw, now, server) } };
}

/** The table's events (none when the table is missing or broken). */
export const eventsOf = (h: LiveHost): LiveEvent[] => tableEvents(h.table().events);

/** The pass's counters, liveRuns from the record. */
export const countersOf = (h: LiveHost, live: LiveSave): Counters => ({ ...h.counters(), liveRuns: live.runs });

/** The pass with its XP and level, as counted now. */
export function passView(pass: PassSave, c: Counters): { pass: PassSave; xp: number; level: number; claimable: number } {
  const quests = doneQuests(pass, c);
  const p = { ...pass, quests };
  const xp = passXp(pass, c, quests);
  const level = levelOf(xp);
  return { pass: p, xp, level, claimable: claimable(p, level).length };
}

/** The home screen opening: time, ended events, the pass. Writes the record once. */
export function openHome(h: LiveHost): LiveHome {
  const { now, live: start } = nowOf(h);
  const events = eventsOf(h);
  const { ev, ended } = endEvents(h.table().fresh ? events : null, start.ev, now);
  for (const x of ended) {
    if (x.crystals > 0) h.grant({ crystals: x.crystals });
    h.track('event_end', { ev: x.id, coins: x.coins, crystals: x.crystals });
  }
  let live = trimLive({ ...start, ev });
  const c = countersOf(h, live);
  const season = seasonOf(now);
  let rolled: LiveHome['rolled'];
  if (!live.pass && h.cleared() >= UNLOCK_CLEARED) live = { ...live, pass: newPass(season, c) };
  else if (live.pass && season > live.pass.season) {
    const old = live.pass.season;
    const r = rollSeason(live.pass, season, c);
    r.rewards.forEach((x) => h.grant(x.reward));
    live = { ...live, pass: r.pass };
    rolled = { season: old, rewards: r.rewards.map((x) => x.reward) };
  }
  h.setLive(live);
  const shown = shownEvents(events, live.ev, live.old, now).map(({ event: e, phase }) => ({ e, phase, rec: live.ev[e.id] }));
  const pass = live.pass && h.passOn() ? passView(live.pass, c) : undefined;
  return { now, events: shown, ...(pass ? { pass } : {}), ended, ...(rolled ? { rolled } : {}) };
}

/** After an event battle: coins for it (none past the day's paid runs or once the event closed). */
export function eventRun(h: LiveHost, id: string, r: EventResult): number {
  const e = eventsOf(h).find((x) => x.id === id);
  if (!e) return 0;
  const { now, live } = nowOf(h);
  const out = afterRun(e, live.ev[id] ?? newRec(e), r, now);
  h.setLive(trimLive({ ...live, runs: live.runs + (out.coins > 0 ? 1 : 0), ev: { ...live.ev, [id]: out.rec } }));
  h.track('event_run', { ev: id, won: r.won, coins: out.coins });
  return out.coins;
}

/** What a shop line hands out. */
export function lineRewards(line: ShopLine): PassReward[] {
  if (line.item === 'crystals') return [{ crystals: line.n }];
  if (line.item === 'shards') return [{ shards: line.n }];
  if (line.item === 'badge') return [];
  return Array.from({ length: line.n }, () => ({ chest: line.item }));
}

export type BuyWhy = 'closed' | 'sold' | 'coins' | 'item' | 'gone';

/** Buys line `i` of event `id`'s shop: the line, or why not. */
export function buy(h: LiveHost, id: string, i: number): { line: ShopLine } | { why: BuyWhy } {
  const e = eventsOf(h).find((x) => x.id === id);
  if (!e) return { why: 'gone' };
  const { now, live } = nowOf(h);
  const out = buyLine(e, live.ev[id] ?? newRec(e), i, now);
  if ('why' in out) return out;
  const marks = out.line.item === 'badge' && !live.marks.includes(id) ? [...live.marks, id].slice(-50) : live.marks;
  h.setLive(trimLive({ ...live, marks, ev: { ...live.ev, [id]: out.rec } }));
  lineRewards(out.line).forEach((r) => h.grant(r));
  h.track('event_buy', { ev: id, item: out.line.item, n: out.line.n, price: out.line.price });
  return { line: out.line };
}

/** Claims pass level `lv` (or every reached level, `lv` 0): the rewards handed out. */
export function claimPass(h: LiveHost, lv: number): PassReward[] {
  const { live } = nowOf(h);
  if (!live.pass) return [];
  const view = passView(live.pass, countersOf(h, live));
  let pass: PassSave;
  let rewards: { lv: number; reward: PassReward }[];
  if (lv === 0) ({ pass, rewards } = claimAll(view.pass, view.level));
  else {
    const one = claimLevel(view.pass, lv, view.level);
    if (!one) return [];
    pass = one.pass;
    rewards = [{ lv, reward: one.reward }];
  }
  h.setLive({ ...live, pass });
  rewards.forEach((x) => {
    h.grant(x.reward);
    h.track('pass_claim', { lv: x.lv, season: pass.season });
  });
  return rewards.map((x) => x.reward);
}
