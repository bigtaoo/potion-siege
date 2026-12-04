// The first battles' buying pace (ref/design/live-data-2026-11.md, 九): after battle 1 the guide
// used to walk a new player through spending every crystal in twenty seconds, five levels at once,
// and the home had nothing left to want. Over the first `pace.battles` battles each one played,
// won or lost, opens `pace.perBattle` more buys (potion or workshop levels); the crystals keep
// piling up meanwhile and pay for the rest once the pace is over, so nothing a player can buy
// overall is lower. Only the home screen holds to it: the sim's buy functions (and so the economy
// and balance runs, and saves built for tests) do not.

import { BALANCE, HERO_KINDS } from './types';
import { WORKSHOP_IDS, type MetaSave } from './metaSchema';

const PACE = BALANCE.meta.pace;

/** The potion and workshop levels bought so far (every potion starts at level 1). */
export function buysMade(m: MetaSave): number {
  let n = 0;
  for (const k of HERO_KINDS) n += Math.max(0, m.heroes[k] - 1);
  for (const id of WORKSHOP_IDS) n += m.workshop[id];
  return n;
}

/** How many more buys the home lets through now: `perBattle` for each battle played so far less
 *  those made; any number before the first battle (the guide sends a new player to battle
 *  first) and after the pace's last one. */
export function buysLeft(m: MetaSave): number {
  if (m.runs < 1 || m.runs > PACE.battles) return Infinity;
  return Math.max(0, PACE.perBattle * m.runs - buysMade(m));
}

/** Whether the pace holds a buy back now (the crystals may pay for it). */
export function paceHeld(m: MetaSave): boolean {
  return buysLeft(m) <= 0;
}
