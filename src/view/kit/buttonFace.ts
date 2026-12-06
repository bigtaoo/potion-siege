// A button's face in each of its states (visual-polish-plan §1.3), light from the upper left:
// - ready: the colour at full strength, a gloss band over its top 35%, an 8-unit lip under it and
//   its shadow down and to the right, so it reads as something to press
// - poor (short of gold): the same face darkened to 55%, no gloss; the price goes red
// - locked (waiting on a cooldown or a full grid): the locked grey-brown, with how far the wait
//   has come as a bar along its bottom
// - off: a dark taupe, for a button that does nothing here at all

import type { Graphics } from 'pixi.js';
import { shade } from './materials';
import { P } from './palette';

export type ButtonState = 'ready' | 'poor' | 'locked' | 'off';

/** The button colours: its face and the darker lip under it. */
export const FACES = {
  green: [P.green, P.greenDark],
  brass: [P.brass, P.brassDark],
  violet: [P.violet, P.violetDark],
  red: [P.red, P.redDark],
} as const;
export type FaceKind = keyof typeof FACES;

/** A face a button short of gold is darkened to. */
export const POOR = 0.55;
const LIP = 8;

/** The face and lip colours of a `kind` button in `state`. */
export function faceColors(kind: FaceKind, state: ButtonState): readonly [number, number] {
  if (state === 'off') return [P.off, P.offDark];
  if (state === 'locked') return [P.locked, shade(P.locked, 0.7)];
  const [face, lip] = FACES[kind];
  return state === 'poor' ? [shade(face, POOR), shade(lip, POOR)] : [face, lip];
}

/** Draws a `w` x `h` button centred on the origin with corner radius `r`; `progress` (0..1) is how
 *  far a locked button's wait has come, drawn as a bar along its bottom. */
export function drawFace(g: Graphics, w: number, h: number, r: number, kind: FaceKind, state: ButtonState, progress: number | null = null): Graphics {
  const [face, lip] = faceColors(kind, state);
  const x = -w / 2;
  const y = -h / 2;
  g.clear();
  // the shadow falls down and to the right, away from the light
  g.roundRect(x + 3, y + LIP, w, h, r).fill({ color: P.shade, alpha: state === 'ready' ? 0.45 : 0.3 });
  g.roundRect(x, y, w, h, r).fill(lip);
  g.roundRect(x, y, w, h - LIP, r).fill(face);
  if (state === 'ready') {
    const band = (h - LIP) * 0.35;
    g.roundRect(x + r * 0.45, y + 6, w - r * 0.9, band - 6, Math.min(r * 0.6, band / 2)).fill({ color: P.gloss, alpha: 0.32 });
    // a glint where the light first strikes it
    g.circle(x + r * 0.7, y + band * 0.55, Math.max(3, band * 0.16)).fill({ color: P.gloss, alpha: 0.7 });
  }
  if (state === 'locked' && progress !== null) {
    const bw = w - 2 * Math.max(22, r * 0.6);
    const by = y + h - LIP - 22;
    g.roundRect(-bw / 2, by, bw, 12, 6).fill({ color: P.line, alpha: 0.45 });
    if (progress > 0) g.roundRect(-bw / 2, by, Math.max(12, bw * Math.min(1, progress)), 12, 6).fill(P.brassLight);
  }
  return g.roundRect(x, y, w, h, r).stroke({ width: 6, color: P.line });
}
