// The daily login panel over the home screen: the seven days of the track and the claim.

import type { Container } from 'pixi.js';
import { t } from '../../i18n';
import { canClaimLogin, loginDay, loginReward } from '../../sim/daily';
import type { MetaSave } from '../../sim/meta';
import { PillButton } from '../kit';
import type { MenuFit } from '../viewport';
import { frame } from './frame';
import { crystalDay, dayTrack } from './dayTrack';
import type { HomeActions } from './types';

/** The seven days of the login track: claimed ones ticked, today's lit up. */
export function loginPanel(m: MetaSave, act: HomeActions, today: string, fit: MenuFit): Container {
  const h = 820;
  const { panel, box } = frame(act, t('login'), h, fit);
  const can = canClaimLogin(m, today);
  let done = loginDay(m);
  if (!can && done === 0 && m.daily.claims > 0) done = 7;
  box.addChild(dayTrack(done, can, -190, (i, last) => crystalDay(loginReward(i), last)));
  const claim: PillButton = new PillButton(can ? t('claim') : t('tomorrow'), 520, 140, 'green', () => act.claimLogin(claim), 52).setEnabled(can);
  claim.position.set(0, h / 2 - 110);
  claim.label = 'claim_login';
  box.addChild(claim);
  return panel;
}
