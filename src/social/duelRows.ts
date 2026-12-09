// What a duel row says, from the inbox (api.ts Duel): whose turn it is, who won (the deeper run:
// the higher wave, then the longer time on it, as server/duels.mjs counts), and whether this game
// can play it at all (a duel is played on the sim of the version that sent it).

import type { Duel, Side } from './api';
import type { SocialKey } from './text';

/** 1: a is ahead, -1: b is, 0: a draw. */
export const compareRuns = (a: { wave?: number; ticks?: number }, b: { wave?: number; ticks?: number }): number =>
  Math.sign((a.wave ?? 0) - (b.wave ?? 0)) || Math.sign((a.ticks ?? 0) - (b.ticks ?? 0));

const stands = (s: Side): boolean => s.state === 'ok' || s.state === 'unverified';

export interface Row {
  /** The other player's side. */
  other: Side;
  /** This player's side. */
  mine: Side;
  /** The row's status words. */
  status: SocialKey;
  /** Whether this player can play the duel now. */
  play: boolean;
  /** Why it cannot be played on this version, if that is why. */
  blocked: SocialKey | null;
}

/** One row per other player: each friend a duel was sent to, or the challenger of one received.
 *  `version`: this game's replay version. */
export function duelRows(d: Duel, version: number): Row[] {
  if (d.mine) return d.to.map((s) => ({ other: s, mine: d.a, status: statusOf(d.a, s), play: false, blocked: null }));
  const me = d.to[0];
  if (!me) return [];
  const blocked: SocialKey | null = me.state !== 'open' ? null : d.version > version ? 'update' : d.version < version ? 'older' : null;
  return [{ other: d.a, mine: me, status: me.state === 'open' ? (blocked ?? 'open') : statusOf(me, d.a), play: me.state === 'open' && !blocked, blocked }];
}

/** The status of `mine` against `other`, from this player's side. */
function statusOf(mine: Side, other: Side): SocialKey {
  if (other.state === 'expired' || other.state === 'open') return other.state;
  if (other.state === 'bad' || mine.state === 'bad') return 'bad';
  if (!stands(mine) || !stands(other)) return 'proving';
  const c = compareRuns(mine, other);
  return c > 0 ? 'won' : c < 0 ? 'lost' : 'draw';
}

/** Days left to answer, rounded up (0 once past). */
export const daysLeft = (d: Duel, now: number): number => Math.max(0, Math.ceil((d.expires - now) / 86_400_000));

/** Whether either side's run in the result stands only as claimed (shown as unverified). */
export const unverified = (r: Row): boolean => r.mine.state === 'unverified' || r.other.state === 'unverified';
