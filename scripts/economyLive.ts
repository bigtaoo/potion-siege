// The economy bot's live side (S20, ref/design/s20-events-pass.md section 7): the season pass and
// an event every other week. LIVE=0 plays without, for a baseline.
// - the pass opens at UNLOCK_CLEARED; its XP is read from the save's counters as the game does, its
//   reached levels claimed after every battle, a new season every SEASON_DAYS bot days;
// - events: the second week of every two, seven days, the three templates in turn with the design's
//   example shop (section 2.1), checked by the server's own rules; the bot plays its paid runs
//   (EVENT_RUNS, casual 1 a day, else 3) before its frontier, and buys gold, silver, crystals and
//   shards as the coins come in (never the badge). EVENT_EXTRA=1 plays them on top of the day's
//   minutes instead of out of them.
import { CHEST_IDS, queueChest, type ChestId } from '../src/sim/cardSave';
import { earnCrystals } from '../src/sim/economy';
import { liveCounters } from '../src/sim/live/counters';
import { cleanEvent } from '../server/eventKeys.mjs';
import { afterRun, buyLine, canPlay, newRec, type EventResult, type EvRec, type LiveEvent, type ShopLine } from '../src/sim/live/events';
import { capOf, eventSetup } from '../src/sim/live/eventSetup';
import { DAY_MS } from '../src/sim/live/liveTime';
import { claimAll, doneQuests, levelOf, newPass, passXp, rollSeason, UNLOCK_CLEARED, type PassReward, type PassSave } from '../src/sim/live/pass';
import { SEASON_DAYS } from '../src/sim/live/season';
import type { BattleSetup } from '../src/sim/battleSetup';
import type { MetaSave } from '../src/sim/metaSchema';

export const LIVE = process.env.LIVE !== '0';
/** EVENT_EXTRA=1: the event's runs come on top of the day's minutes (a player back for the event), not out of them. */
export const EVENT_EXTRA = process.env.EVENT_EXTRA === '1';

/** The bot's live record: the pass, the paid event runs so far, each event's record. */
export interface BotLive {
  pass: PassSave | null;
  runs: number;
  ev: Record<string, EvRec>;
}

export const newBotLive = (): BotLive => ({ pass: null, runs: 0, ev: {} });

const isChest = (id: string): id is ChestId => (CHEST_IDS as readonly string[]).includes(id);

/** Hands out a reward; the crystals in it. */
function grant(m: MetaSave, r: PassReward): number {
  if (r.shards) m.cards.shards += r.shards;
  if (r.chest && isChest(r.chest)) queueChest(m, r.chest);
  if (r.crystals) earnCrystals(m, r.crystals);
  return r.crystals ?? 0;
}

/** The pass after the day's play so far: opened, rolled into a new season, reached levels claimed;
 *  the crystals it handed out. */
export function tendPass(st: BotLive, m: MetaSave, day: number): number {
  const c = { ...liveCounters(m), liveRuns: st.runs };
  const season = Math.floor(day / SEASON_DAYS);
  if (!st.pass) {
    if (m.cleared < UNLOCK_CLEARED) return 0;
    st.pass = newPass(season, c);
  }
  let got = 0;
  const rolled = rollSeason(st.pass, season, c);
  for (const r of rolled.rewards) got += grant(m, r.reward);
  const p = { ...rolled.pass, quests: doneQuests(rolled.pass, c) };
  const claimed = claimAll(p, levelOf(passXp(p, c)));
  for (const r of claimed.rewards) got += grant(m, r.reward);
  st.pass = claimed.pass;
  return got;
}

const SHOP: ShopLine[] = [
  { item: 'crystals', n: 100, price: 60, limit: 3 },
  { item: 'shards', n: 30, price: 40, limit: 3 },
  { item: 'silver', n: 1, price: 150, limit: 1 },
  { item: 'gold', n: 1, price: 300, limit: 1 },
  { item: 'badge', n: 1, price: 200, limit: 1 },
];
const BUY_ORDER = ['gold', 'silver', 'crystals', 'shards'];

const TEMPLATES = [
  { kind: 'rush', name: 'gearFair', params: { stage: 25, waves: 8 }, earn: { perBoss: 12, clear: 30, paidRuns: 3 } },
  {
    kind: 'lineup', name: 'guestShelf',
    params: { heroes: ['fire', 'ice', 'poison', 'wind'], level: 20, stage: 20, waves: 8 }, earn: { perWave: 4, clear: 30, paidRuns: 3 },
  },
  { kind: 'tower', name: 'boilingPot', params: { rules: ['swift'], hpScale: 1, floors: 20 }, earn: { perFloor: 4, paidRuns: 3 } },
];

const iso = (day: number) => new Date(day * DAY_MS).toISOString().replace('.000', '');

/** The event playing on bot day `day` (its second week of every two), checked by the server's rules. */
export function eventOn(day: number): LiveEvent | null {
  const n = Math.floor(day / 14);
  if (day % 14 < 7) return null;
  const t = TEMPLATES[n % TEMPLATES.length];
  const raw = { id: `bot${n}`, ...t, from: iso(14 * n + 7), to: iso(14 * n + 14), claimHours: 72, minCleared: 10, shop: SHOP };
  const { event, errors } = cleanEvent(raw);
  if (!event) throw new Error(`bot event ${raw.id}: ${errors.join('; ')}`);
  return event;
}

/** The time of the day's event play: mid-morning of bot day `day`. */
const nowOf = (day: number) => day * DAY_MS + 10 * 3_600_000;

/** Today's event battles for `m`: none without an event it can play. */
export function eventBattles(m: MetaSave, day: number, profile: string): { e: LiveEvent; setup: BattleSetup; cap: number; runs: number } | null {
  const e = eventOn(day);
  if (!LIVE || !e || !canPlay(e, nowOf(day), m.cleared)) return null;
  const runs = Number(process.env.EVENT_RUNS ?? (profile === 'casual' ? 1 : 3));
  return { e, setup: eventSetup(m, e), cap: capOf(e), runs: Math.min(runs, e.earn.paidRuns) };
}

/** Books a finished event run and spends the coins: the crystals the shop handed out. */
export function eventRun(st: BotLive, m: MetaSave, e: LiveEvent, day: number, r: EventResult): number {
  const now = nowOf(day);
  const out = afterRun(e, st.ev[e.id] ?? newRec(e), r, now);
  if (out.coins > 0) st.runs++;
  let rec = out.rec;
  let got = 0;
  for (const item of BUY_ORDER)
    for (let i = e.shop.findIndex((l) => l.item === item); i >= 0; ) {
      const b = buyLine(e, rec, i, now);
      if ('why' in b) break;
      rec = b.rec;
      if (b.line.item === 'crystals') got += grant(m, { crystals: b.line.n });
      else if (b.line.item === 'shards') grant(m, { shards: b.line.n });
      else for (let k = 0; k < b.line.n; k++) grant(m, { chest: b.line.item });
    }
  st.ev[e.id] = rec;
  return got;
}

/** What a capped run came to (live/eventPlay.ts resultOf). */
export function resultOf(e: LiveEvent, wave: number, lost: boolean, bosses: number): EventResult {
  const cap = capOf(e);
  const won = !lost && wave > cap;
  const waves = won ? cap : Math.max(0, Math.min(cap, wave - 1));
  return { won, waves, floors: e.kind === 'tower' ? waves : 0, bosses };
}
