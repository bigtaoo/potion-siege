// The rig cuts that come with the art after the first battle's (laterData.ts). Until they are in,
// a look or bottle that needs one is drawn as one picture, as one whose cut does not fit: its
// texture comes in the same art tier, after them (art.ts restOfArt), so in practice it never is.

import type { RigData } from './rig';

export type LaterCut =
  | 'anvil'
  | 'brute'
  | 'clock'
  | 'flyer'
  | 'gearCore'
  | 'potionAmber'
  | 'potionCharm'
  | 'potionComet'
  | 'potionLight'
  | 'potionMetal'
  | 'potionPoison'
  | 'potionStone'
  | 'potionTide'
  | 'potionUmbra'
  | 'potionVine'
  | 'potionWind'
  | 'runner'
  | 'tank'
  | 'tripod'
  | 'tripodBare'
  | 'winder';

let cuts: Record<LaterCut, RigData> | null = null;
let loading: Promise<void> | null = null;

/** `name`'s cut once it has come in. */
export function laterCut(name: LaterCut): RigData | undefined {
  return cuts?.[name];
}

/** Fetches the cuts once; a failed fetch is tried again next time, and leaves them all in one piece. */
export function loadLaterCuts(): Promise<void> {
  return (loading ??= import('./laterData').then(
    (m) => void (cuts = m.LATER_CUTS),
    (err: unknown) => {
      loading = null;
      console.warn('rigs: the later cuts failed to load, drawing those looks whole', err);
    },
  ));
}
