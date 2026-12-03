// The wall's health in three bands (ui-palette-audit §9.2, decided in visual-polish-plan A.6):
// green while more than half is left, amber down to a quarter, red below that. Three, not
// standing's four, so each change is one the player notices: "half gone" and "nearly gone".

import { P } from './palette';

/** Above this share of its health the wall reads green. */
export const HP_GREEN = 0.5;
/** Above this (and up to HP_GREEN) amber; at or below it red. */
export const HP_AMBER = 0.25;

/** The tube's potion and the shine along its top for a wall `frac` (0..1) whole. */
export function hpBand(frac: number): readonly [body: number, light: number] {
  if (frac > HP_GREEN) return [P.green, P.greenLight];
  if (frac > HP_AMBER) return [P.amber, P.amberLight];
  return [P.red, P.redLight];
}
