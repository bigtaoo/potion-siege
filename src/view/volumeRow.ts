// The volume sliders under the music and sound effects switches, in the settings panel and the
// pause panel. The switch stays the one-tap mute; the slider sets how loud, and dragging it up
// from nothing turns a muted sound back on (sim/soundSave.ts). The slider sits beside its row, not
// in it, so a drag never reaches the row's tap; and it stops its press from reaching a scrolling
// page under it.

import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import type { MetaSave } from '../sim/meta';
import { VOLUME_FIELD, type VolumeKind } from '../sim/soundSave';
import { LIGHT, P } from './kit';
import type { SoundSwitch } from './soundSwitches';

/** Sets a volume: `done` when the finger lets go, for the save and a redraw. */
export type VolumeSet = (which: VolumeKind, v: number, done: boolean) => void;

const TRACK_H = 20;
const KNOB = 24;

/** Whether a switch carries a slider. */
export function hasVolume(which: SoundSwitch): which is VolumeKind {
  return which === 'music' || which === 'sfx';
}

/** A slider `width` long from x 0, at `value` (0..1), green while its sound is on. */
export function volumeSlider(value: number, on: boolean, width: number, set: (v: number, done: boolean) => void): Container {
  const c = new Container();
  c.label = 'volume';
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.hitArea = new Rectangle(-KNOB - 10, -KNOB - 18, width + 2 * KNOB + 20, 2 * KNOB + 36);
  const fill = new Graphics();
  const knob = new Graphics();
  c.addChild(fill, knob);
  let v = value;
  const draw = (): void => {
    const x = v * width;
    fill
      .clear()
      .roundRect(0, -TRACK_H / 2, width, TRACK_H, TRACK_H / 2)
      .fill(LIGHT.inset)
      .stroke({ width: 4, color: LIGHT.edge });
    if (x > 2) fill.roundRect(0, -TRACK_H / 2, Math.max(TRACK_H, x), TRACK_H, TRACK_H / 2).fill(on ? P.greenOn : P.wood);
    knob
      .clear()
      .circle(x, 4, KNOB)
      .fill({ color: P.line, alpha: 0.3 })
      .circle(x, 0, KNOB)
      .fill(on ? P.brassLight : LIGHT.face)
      .stroke({ width: 5, color: P.line });
  };
  draw();
  let held = false;
  const at = (e: FederatedPointerEvent): number => Math.round(Math.min(1, Math.max(0, c.toLocal(e.global).x / width)) * 100) / 100;
  const move = (e: FederatedPointerEvent, done: boolean): void => {
    v = at(e);
    on ||= v > 0;
    draw();
    set(v, done);
  };
  c.on('pointerdown', (e) => {
    e.stopPropagation();
    held = true;
    move(e, false);
  });
  c.on('globalpointermove', (e) => {
    if (held) move(e, false);
  });
  const up = (e: FederatedPointerEvent): void => {
    if (!held) return;
    held = false;
    move(e, true);
  };
  c.on('pointerup', up);
  c.on('pointerupoutside', up);
  c.on('pointertap', (e) => e.stopPropagation());
  return c;
}

/** The slider for a switch's row: the row's name moves up to make room, the slider goes under it
 *  from `x`, `width` long, as a sibling of the row in `box`. Nothing for the other switches. */
export function addVolume(box: Container, row: Container, name: Container, m: MetaSave, which: SoundSwitch, x: number, width: number, set: VolumeSet): void {
  if (!hasVolume(which)) return;
  name.y -= 30;
  const s = volumeSlider(m.sound[VOLUME_FIELD[which]], m.sound[which], width, (v, done) => set(which, v, done));
  s.position.set(row.x + x, row.y + 38);
  box.addChild(s);
}
