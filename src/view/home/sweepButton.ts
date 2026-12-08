// The battle tab's sweep: on a normal stage won with three stars, a pill under the stage card
// that pays the stage's battle at once (sim/sweep.ts). Green while one of today's free sweeps
// is left, purple with the ad's screen while an ad buys one more (where one can play),
// darkened once the day's are all used (a tap says so).

import { Container } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { sweepable, sweepAdOffered, sweepsLeft } from '../../sim/sweep';
import { PillButton, refuse } from '../kit';
import { adIcon } from './shared';
import { leadIcon } from './starChestBar';
import type { HomeActions } from './types';

export const SWEEP_W = 280;
const SWEEP_H = 64;

/** The sweep shows on the chosen stage when it can be swept, never on hard mode. */
export function sweepShown(m: MetaSave): boolean {
  return !m.stars.hardMode && sweepable(m, m.stage);
}

/** The sweep pill centred on (x, y); `ads`: a rewarded ad can be played now. */
export function sweepButton(root: Container, m: MetaSave, act: HomeActions, today: string, ads: boolean, x: number, y: number): PillButton {
  const left = sweepsLeft(m, today);
  const ad = ads && left <= 0 && sweepAdOffered(m, today);
  const tap = () => act.sweep(b);
  const b = new PillButton(ad ? t('sweep.ad') : t('sweep.go', { n: left }), SWEEP_W, SWEEP_H, ad ? 'purple' : 'green', tap, 30);
  if (ad) leadIcon(b, adIcon(), SWEEP_W, SWEEP_H, 0.36);
  if (left <= 0 && !ad) b.setEnabled(false).whenOff(() => refuse(b, t('sweep.out')));
  b.label = 'sweep';
  b.position.set(x, y);
  root.addChild(b);
  return b;
}
