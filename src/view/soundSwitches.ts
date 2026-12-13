// The switches the settings panel and the pause panel share: music, sound effects, reduce shake,
// where the device can vibration, and the hints when the player stands still, each with its icon;
// and the play and access panel's (home/comfortPanel.ts), whose icons are in comfortIcons.ts.

import { Graphics, type Container, type Text } from 'pixi.js';
import { t } from '../i18n';
import type { MetaSave } from '../sim/meta';
import { AUTO_MERGE_AFTER, autoMergeOpen } from '../sim/autoMerge';
import { comfortIcon } from './comfortIcons';
import { fit as fitText, ink, P } from './kit';
import { shakeOn } from './media';
import { TOP_PICK_UNTIL } from './nudges';

/** The play and access panel's switches: auto-merge (the pause panel's too, once open), the
 *  colourblind marks and the large text. */
export type ComfortSwitch = 'autoMerge' | 'colorblind' | 'bigText';
export type SoundSwitch = 'music' | 'sfx' | 'shake' | 'haptics' | 'hints' | ComfortSwitch;

export const COMFORT_SWITCHES: readonly ComfortSwitch[] = ['autoMerge', 'colorblind', 'bigText'];

function isComfort(which: SoundSwitch): which is ComfortSwitch {
  return (COMFORT_SWITCHES as readonly SoundSwitch[]).includes(which);
}

/** A switch's name on its row. */
export function switchName(which: SoundSwitch): string {
  return isComfort(which) ? t(`comfort.${which}`) : t(`sound.${which}`);
}

/** The switches in their order: vibration only where the device has it. */
export function soundSwitches(vibrate: boolean): SoundSwitch[] {
  return vibrate ? ['music', 'sfx', 'shake', 'haptics', 'hints'] : ['music', 'sfx', 'shake', 'hints'];
}

/** What a switch shows. The `shake` switch reads 「减少晃动」 (reduce shake): on when the screen
 *  does not shake, which until it is set follows the system's reduced motion. */
export function switchOn(m: MetaSave, which: SoundSwitch): boolean {
  return which === 'shake' ? !shakeOn(m.sound.shake) : m.sound[which];
}

/** Flips a switch in the save; screen shake from what it showed. */
export function flipSwitch(m: MetaSave, which: SoundSwitch): void {
  if (which === 'shake') m.sound.shake = !shakeOn(m.sound.shake);
  else m.sound[which] = !m.sound[which];
}

/** The hints switch does nothing in the first battles, which always point (nudges.ts), nor
 *  auto-merge before stage AUTO_MERGE_AFTER is cleared: there it stands greyed with a line saying so under its
 *  name, and still keeps the choice for later. Auto-merge open says what it does instead. */
export function earlyNote(m: MetaSave, which: SoundSwitch, name: Text, sw: Container, width: number): Text | null {
  const words = noteFor(m, which);
  if (!words) return null;
  name.y -= 20;
  if (words.early) sw.alpha = 0.5;
  const note = ink(words.text, 28, { fill: P.inkSoft });
  note.anchor.set(0, 0.5);
  note.position.set(name.x, name.y + 44);
  fitText(note, width);
  return note;
}

function noteFor(m: MetaSave, which: SoundSwitch): { text: string; early: boolean } | null {
  if (which === 'hints' && m.runs < TOP_PICK_UNTIL) return { text: t('sound.hintsEarly', { n: TOP_PICK_UNTIL }), early: true };
  if (which !== 'autoMerge') return null;
  return autoMergeOpen(m) ? { text: t('comfort.autoMergeHow'), early: false } : { text: t('unlockAt', { n: AUTO_MERGE_AFTER }), early: true };
}

/** A switch's icon, drawn on a medal 56 across. */
export function switchIcon(which: SoundSwitch, on: boolean): Graphics {
  if (isComfort(which)) return comfortIcon(which);
  if (which === 'music') return noteIcon();
  if (which === 'sfx') return speakerIcon(on);
  if (which === 'shake') return shakeIcon(on);
  if (which === 'hints') return bulbIcon();
  return phoneIcon();
}

/** Two beamed eighth notes. */
function noteIcon(): Graphics {
  return new Graphics()
    .poly([-16, -26, 22, -36, 22, -24, -16, -14])
    .fill(P.cream)
    .stroke({ width: 4, color: P.line, join: 'round' })
    .rect(-18, -20, 7, 44)
    .fill(P.cream)
    .rect(16, -30, 7, 44)
    .fill(P.cream)
    .ellipse(-22, 24, 12, 9)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line })
    .ellipse(12, 14, 12, 9)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line });
}

/** A speaker with sound waves, or with a cross when off. */
function speakerIcon(on: boolean): Graphics {
  const g = new Graphics()
    .poly([-30, -10, -16, -10, 2, -26, 2, 26, -16, 10, -30, 10])
    .fill(P.cream)
    .stroke({ width: 4, color: P.line, join: 'round' });
  if (on) {
    g.arc(4, 0, 14, -0.9, 0.9).stroke({ width: 6, color: P.cream, cap: 'round' });
    g.arc(4, 0, 26, -0.9, 0.9).stroke({ width: 6, color: P.cream, cap: 'round' });
  } else {
    g.moveTo(12, -12).lineTo(32, 12).moveTo(32, -12).lineTo(12, 12).stroke({ width: 7, color: P.cream, cap: 'round' });
  }
  return g;
}

/** A tilted frame with motion strokes either side: the screen shaking. */
function shakeIcon(calm: boolean): Graphics {
  const g = new Graphics();
  g.roundRect(-16, -20, 32, 40, 5).fill(P.cream).stroke({ width: 4, color: P.line });
  // reduced: the screen stands still and upright
  if (calm) return g;
  g.rotation = -0.18;
  g.moveTo(-26, -14).lineTo(-26, 14).moveTo(-34, -8).lineTo(-34, 8);
  g.moveTo(26, -14).lineTo(26, 14).moveTo(34, -8).lineTo(34, 8);
  g.stroke({ width: 5, color: P.cream, cap: 'round' });
  return g;
}

/** A phone with buzz zigzags either side: vibration. */
function phoneIcon(): Graphics {
  return new Graphics()
    .roundRect(-13, -26, 26, 52, 6)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line })
    .circle(0, 18, 3)
    .fill(P.line)
    .moveTo(-22, -16).lineTo(-28, -8).lineTo(-22, 0).lineTo(-28, 8).lineTo(-22, 16)
    .moveTo(22, -16).lineTo(28, -8).lineTo(22, 0).lineTo(28, 8).lineTo(22, 16)
    .stroke({ width: 4, color: P.cream, cap: 'round', join: 'round' });
}

/** A light bulb on its screw base: a hint. */
function bulbIcon(): Graphics {
  return new Graphics()
    .circle(0, -8, 20)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line })
    .roundRect(-10, 10, 20, 18, 4)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line })
    .moveTo(-10, 18)
    .lineTo(10, 18)
    .stroke({ width: 3, color: P.line });
}
