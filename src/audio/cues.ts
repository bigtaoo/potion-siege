// Which sound each battle event makes, and the named cues the screens play (S07's rewards).

import type { BattleEvent } from '../sim/types';
import { isHordeWave } from '../sim/horde';
import type { SampleId } from './samples';
import type { SfxId } from './sfx';

export interface Cue {
  id: SfxId | SampleId;
  /** Stereo position, -1 (left) .. 1 (right). */
  pan?: number;
  /** Playback rate on top of the sound's own random spread. */
  rate?: number;
  /** Extra level, 0..1. */
  gain?: number;
  /** The music ducks under it while it plays (reactions, spells). */
  duck?: boolean;
}

/** A reward chest opening. */
export const CHEST_OPEN: Cue = { id: 'chestOpen' };
/** A potion or a part upgraded. */
export const UPGRADE: Cue = { id: 'upgrade' };
/** Something unlocked: a potion, a chapter, a mode. */
export const UNLOCK: Cue = { id: 'unlock' };

/** The `n`th star (0, 1, 2) landing on the result board: each one a step higher. */
export const starCue = (n: number): Cue => ({ id: 'star', rate: [1, 1.122, 1.26][Math.max(0, Math.min(2, n))] });

/** A hero kind's hit; unknown kinds (a potion added later) fall back to the arcane zap. */
const HIT: Record<string, SfxId> = {
  arcane: 'hitArcane',
  fire: 'hitFire',
  ice: 'hitIce',
  lightning: 'hitLightning',
  poison: 'hitPoison',
  wind: 'hitWind',
  light: 'hitLight',
  metal: 'hitMetal',
  vine: 'hitVine',
  // the S18 potions borrow: a wave's splash, a stone's knock, a hex's zap
  tide: 'hitPoison',
  stone: 'hitMetal',
  umbra: 'hitArcane',
  // batch 2's own
  amber: 'hitResin',
  comet: 'hitComet',
  charm: 'hitKiss',
};

/** The board is 1080 wide: its left edge pans a little left, its right a little right. */
const pan = (x: number): number => Math.max(-0.6, Math.min(0.6, (x / 1080 - 0.5) * 1.2));

export function battleCues(events: readonly BattleEvent[]): Cue[] {
  const out: Cue[] = [];
  for (const ev of events) {
    switch (ev.type) {
      case 'hit':
        out.push({ id: HIT[ev.kind] ?? 'hitArcane', pan: pan(ev.x) });
        break;
      case 'kill':
        out.push(ev.boss ? { id: 'kill', pan: pan(ev.x), rate: 0.6, gain: 1 } : { id: 'kill', pan: pan(ev.x), gain: 0.8 });
        break;
      case 'summon':
        out.push({ id: 'summon' });
        break;
      case 'merge':
        // a higher star pours a little higher
        out.push({ id: 'merge', rate: 0.94 + ev.star * 0.04 });
        break;
      case 'offer':
        // the upgrade button's click (the hud's buttons have no click of their own)
        if (ev.reason !== 'ultimate') out.push({ id: 'tap' });
        break;
      case 'cast':
        // the flask leaves the hand with a low pour
        out.push({ id: 'merge', rate: 0.75, duck: true });
        break;
      case 'flask':
        // the bomb: a boom of its own, not a fire potion's whoosh lost among the others; the frost
        // and the acid: their potions' own sounds, deeper and louder
        out.push(
          ev.skill === 'bomb'
            ? { id: 'blast', pan: pan(ev.x), duck: true }
            : { id: ev.skill === 'frost' ? 'hitIce' : 'hitPoison', pan: pan(ev.x), rate: 0.7, gain: 1, duck: true },
        );
        break;
      case 'cellOpen':
        out.push({ id: 'crystal' });
        break;
      case 'wave':
        out.push({ id: ev.boss ? 'boss' : isHordeWave(ev.wave) ? 'horde' : 'wave' });
        break;
      case 'wallHit':
        out.push({ id: 'wallHit' });
        break;
      case 'reaction':
        out.push({ id: `rx_${ev.id}`, pan: pan(ev.x), duck: true });
        break;
      case 'end':
        out.push({ id: ev.won ? 'win' : 'lose' });
        break;
      default:
        // the rest (beams, chains, shots, pushes...) ride on the hits they end in
        break;
    }
  }
  return out;
}
