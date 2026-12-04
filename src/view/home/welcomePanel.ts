// The welcome week panel over the home screen: the seven gifts of a new install (sim/welcome.ts),
// laid out as the login track is, with the potion as the big seventh. So the two are not taken
// for each other, this one has a red title and its gifts are wrapped: a rose tile with a bow.

import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { canClaimWelcome, welcomeGift } from '../../sim/welcome';
import { bottle, ink, lightTile, P, PillButton } from '../kit';
import type { MenuFit } from '../viewport';
import { frame } from './frame';
import { crystalDay, dayTrack } from './dayTrack';
import type { HomeActions } from './types';

/** The seven gifts: claimed ones ticked, today's lit up. */
export function welcomePanel(m: MetaSave, act: HomeActions, today: string, fit: MenuFit): Container {
  const h = 860;
  const { panel, box } = frame(act, t('welcome.title'), h, fit, 'red');
  const can = canClaimWelcome(m, today);
  const done = m.welcome.gifts;
  const note = ink(t('welcome.note'), 30, { fill: P.inkSoft });
  note.position.set(0, -330);
  box.addChild(note);
  const track = dayTrack(done, can, -160, (i, last) => {
    const gift = welcomeGift(m, i);
    if (!gift.potion) return crystalDay(gift.crystals, last);
    const art = bottle(gift.potion, 110);
    art.position.set(0, -6);
    const foot = ink(t(`hero.${gift.potion}`), 34);
    foot.position.set(0, 76);
    return { art, foot };
  }, wrapped);
  box.addChild(track);
  const claim: PillButton = new PillButton(can ? t('claim') : t('tomorrow'), 520, 140, 'green', () => act.claimWelcome(claim), 52).setEnabled(can);
  claim.position.set(0, h / 2 - 110);
  claim.label = 'claim_welcome';
  box.addChild(claim);
  return panel;
}

const RIBBON = 0xc9463d;
const RIBBON_DARK = 0x7e2421;

/** A gift not yet opened: the tile blushed rose, a ribbon round its edge and a bow on its top. */
function wrapped(w: number, h: number): Container {
  const c = new Container();
  c.addChild(
    lightTile(w, h, 24),
    new Graphics().roundRect(-w / 2, -h / 2, w, h - 8, 24).fill({ color: RIBBON, alpha: 0.12 }).roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 22, 18).stroke({ width: 5, color: RIBBON, alpha: 0.7 }),
  );
  const bow = new Graphics();
  for (const s of [-1, 1]) bow.ellipse(s * 20, -h / 2 + 2, 20, 12).fill(RIBBON).stroke({ width: 3, color: RIBBON_DARK });
  bow.circle(0, -h / 2 + 3, 9).fill(RIBBON).stroke({ width: 3, color: RIBBON_DARK });
  c.addChild(bow);
  return c;
}
