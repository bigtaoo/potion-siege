// What a volume slider does, on the home screen's settings and in the pause panel: the mixer
// follows the finger at once, and the save is written, and the panel drawn again, when it lets go.

import { setVolume, type VolumeKind } from '../sim/soundSave';
import type { Game } from '../app';

/** A slider's move: `redraw` brings the panel up again with the switch as it now stands. */
export function moveVolume(g: Game, which: VolumeKind, v: number, done: boolean, redraw: () => void): void {
  setVolume(g.save.sound, which, v);
  g.audio.prefs(g.save.sound);
  if (!done) return;
  // the effects' slider lets go with a tap at its new loudness
  if (which === 'sfx') g.audio.play('tap');
  g.store();
  redraw();
}
