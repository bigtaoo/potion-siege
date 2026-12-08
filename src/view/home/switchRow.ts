// One switch's row as the settings and the play and access panels draw it: the icon on its
// medal, the name, a line under it where the switch says more (soundSwitches.ts `earlyNote`) and
// the switch at the tile's end.

import { Container, type Text } from 'pixi.js';
import type { MetaSave } from '../../sim/meta';
import { fit as fitText, ink, lightTile, medal, P, tappable, toggle } from '../kit';
import { earlyNote, switchIcon, switchName, switchOn, type SoundSwitch } from '../soundSwitches';

/** The row of `which` at `y` in `box`, tapped to flip; returns it and its name (the volume
 *  slider moves the name up). */
export function switchRow(box: Container, m: MetaSave, which: SoundSwitch, y: number, flip: () => void): { row: Container; name: Text } {
  const on = switchOn(m, which);
  const r = tappable(new Container(), flip);
  r.position.set(0, y);
  const icon = new Container();
  icon.position.set(-330, 0);
  icon.addChild(medal(56, on ? P.greenOn : P.wood), switchIcon(which, on));
  const name = ink(switchName(which), 50);
  name.anchor.set(0, 0.5);
  name.position.set(-245, -4);
  fitText(name, 300);
  const sw = toggle(on);
  sw.position.set(255, -4);
  r.addChild(lightTile(860, 160), icon, name, sw);
  const note = earlyNote(m, which, name, sw, 440);
  if (note) r.addChild(note);
  box.addChild(r);
  return { row: r, name };
}
