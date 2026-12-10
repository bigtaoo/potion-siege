// The live chunk's two entries on the home screen (S20): the events' pill on the battle tab, over
// the fight button and its goal, and the season pass's ring on the top bar's medal. Their words
// and numbers come worked out from the live chunk (types.ts LiveBar); here they are only drawn.

import { Container, Graphics } from 'pixi.js';
import { fit as fitText, LIGHT, P, redDot, tappable } from '../kit';
import { label } from '../ui';
import type { HomeActions, LiveBar } from './types';

/** How tall the pill is, for the room it takes from the commander. */
export const PILL_H = 60;

/** The pill: the soonest event's name and its time, tapping into the events panel. The text is
 *  `livePillText`, so the minute's tick can change it in place. */
export function livePill(root: Container, pill: NonNullable<LiveBar['pill']>, act: HomeActions, x: number, y: number, maxW: number): Container {
  const c = tappable(new Container(), () => act.live?.('events'));
  c.label = 'livePill';
  c.position.set(x, y);
  const text = fitText(label(`★ ${pill.text}`, 32, { stroke: { color: P.line, width: 5 } }), maxW - 56);
  text.label = 'livePillText';
  const w = Math.min(maxW, text.width + 64);
  c.addChild(new Graphics().roundRect(-w / 2, -PILL_H / 2, w, PILL_H, PILL_H / 2).fill(P.violetDark).stroke({ width: 4, color: P.brassLight }), text);
  if (pill.dot) redDot(c, w / 2 - 6, -PILL_H / 2 + 4);
  root.addChild(c);
  return c;
}

/** The pass's medal face: a ring round its level number. */
export function passRing(level: number): Container {
  const c = new Container();
  const n = label(String(level), level >= 10 ? 38 : 44, { fill: LIGHT.crystal, stroke: { color: P.line, width: 0 } });
  c.addChild(new Graphics().circle(0, 0, 38).stroke({ width: 9, color: P.brass }).circle(0, 0, 38).stroke({ width: 3, color: P.line }), n);
  return c;
}
