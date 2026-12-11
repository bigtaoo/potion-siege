// The save's `live` field (§6), read by the live chunk: the main chunk only carries it. A field
// missing or broken reads as empty, every number is clamped, so a bad save never throws and never
// grants more than a fresh one.

import { int } from '../parse';
import type { EvRec } from './events';
import { LEVELS, type Counters, type PassSave } from './pass';

export interface LiveSave {
  /** The effective time's high-water mark, UTC ms. */
  hw: number;
  /** Event runs that paid coins, ever: the pass's `liveRuns` counter. */
  runs: number;
  /** The pass, from the day it unlocked. */
  pass?: PassSave;
  /** Event records by id, the latest MAX_EV of them, in the order they were first played. */
  ev: Record<string, EvRec>;
  /** Ids of older events, ended, at most MAX_OLD, oldest first. */
  old: string[];
  /** Ids of events whose badge was bought, at most MAX_OLD, oldest first. */
  marks: string[];
}

export const MAX_EV = 6;
export const MAX_OLD = 50;
const BIG = Number.MAX_SAFE_INTEGER;
const ID = /^[a-z0-9]{3,16}$/;

export const newLive = (): LiveSave => ({ hw: 0, runs: 0, ev: {}, old: [], marks: [] });

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function parseCounters(raw: unknown): Counters {
  const out: Counters = {};
  if (plain(raw)) for (const [k, v] of Object.entries(raw)) if (k.length <= 24) out[k] = int(v, 0, BIG, 0);
  return out;
}

function parsePass(raw: unknown): PassSave | undefined {
  if (!plain(raw)) return undefined;
  const mask = (1 << LEVELS) - 1;
  const seasons = (v: unknown): number[] =>
    Array.isArray(v) ? [...new Set(v.filter((b): b is number => Number.isInteger(b) && b >= 0 && b <= 9999))].slice(-200) : [];
  const frames = seasons(raw.frames);
  return {
    season: int(raw.season, 0, 9999, 0),
    snap: parseCounters(raw.snap),
    got: int(raw.got, 0, mask, 0) & mask,
    quests: int(raw.quests, 0, 255, 0),
    ...(typeof raw.paid === 'string' && raw.paid.length <= 16 ? { paid: raw.paid, pgot: int(raw.pgot, 0, mask, 0) & mask } : {}),
    badges: seasons(raw.badges),
    ...(frames.length ? { frames } : {}),
  };
}

function parseRec(raw: unknown): EvRec | undefined {
  if (!plain(raw)) return undefined;
  const buy = Array.isArray(raw.buy) ? raw.buy.slice(0, 8).map((n) => int(n, 0, 99, 0)) : [];
  const rec: EvRec = {
    coins: int(raw.coins, 0, 1e7, 0),
    buy,
    day: int(raw.day, 0, 99, 0),
    runs: int(raw.runs, 0, 99, 0),
    best: int(raw.best, 0, 9999, 0),
    closes: int(raw.closes, 0, BIG, 0),
  };
  return raw.done === true ? { ...rec, done: true } : rec;
}

/** Keeps the latest MAX_EV records; an older one that ended moves its id to `old` (an older one
 *  still open stays until it ends). */
export function trimLive(s: LiveSave): LiveSave {
  const ids = Object.keys(s.ev);
  if (ids.length <= MAX_EV) return s;
  const ev: Record<string, EvRec> = {};
  const old = [...s.old];
  ids.forEach((id, i) => {
    const rec = s.ev[id];
    if (i < ids.length - MAX_EV && rec.done) old.push(id);
    else ev[id] = rec;
  });
  return { ...s, ev, old: old.slice(-MAX_OLD) };
}

export function parseLive(raw: unknown): LiveSave {
  if (!plain(raw)) return newLive();
  const ev: Record<string, EvRec> = {};
  if (plain(raw.ev)) {
    for (const [id, r] of Object.entries(raw.ev).slice(-4 * MAX_EV)) {
      const rec = ID.test(id) ? parseRec(r) : undefined;
      if (rec) ev[id] = rec;
    }
  }
  const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === 'string' && ID.test(id)))] : []);
  const old = ids(raw.old).filter((id) => !(id in ev)).slice(-MAX_OLD);
  const pass = parsePass(raw.pass);
  const marks = ids(raw.marks).slice(-MAX_OLD);
  return trimLive({ hw: int(raw.hw, 0, BIG, 0), runs: int(raw.runs, 0, BIG, 0), ...(pass ? { pass } : {}), ev, old, marks });
}
