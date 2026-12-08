// Which tune the scene calls for: the workshop on the menus and the title, the battle loop while a
// battle runs, the boss theme from the moment a boss walks on until the battle ends, and the
// victory or defeat tune on the result screen. Each scene has two tunes, picked so the player hears
// both over a few battles without one changing under them mid-scene.

import type { TrackId } from '../audio/tracks';
import type { Battle } from '../sim/battle';
import { isBoss } from '../sim/types';

/** What the tune depends on. */
export interface SceneState {
  /** The home screen is up (or the title, with no battle tracked). */
  home: boolean;
  battle: Battle | null;
  /** The battle has ended and its result screen is up. */
  ended: boolean;
  /** Battles played, for the workshop's variant. */
  runs: number;
}

/** Battles in which a boss has shown: the boss theme stays on once it started, also past the
 *  boss's death, so the music does not go back and forth over a boss's last minions. */
const bossSeen = new WeakSet<Battle>();

/** The tune for the scene, or null for none. */
export function sceneTrack(s: SceneState): TrackId | null {
  if (s.home || !s.battle) return s.runs % 2 === 1 ? 'workshop2' : 'workshop';
  const b = s.battle;
  if (s.ended) return b.result === 'won' ? 'victory' : b.result === 'lost' ? 'defeat' : null;
  if (bossSeen.has(b) || b.enemies.some((e) => isBoss(e.kind))) {
    bossSeen.add(b);
    return 'boss';
  }
  return b.setup.stage % 2 === 0 ? 'battle2' : 'battle';
}
