// The desktop keys. Space summons, U upgrades, 1/2/3 cast the charged spell (on the thickest
// crowd, on the enemy nearest the wall, on the toughest one) or, with an offer up, pick its first,
// second or third card; S steps the speed, P pauses and plays on, Esc closes the pause or a panel
// over the home screen. Each key goes the way a tap goes, so it is refused just where a tap is.
// Listed in the play and access panel (view/home/comfortPanel.ts).

import type { Container } from 'pixi.js';
import type { Game } from '../app';
import { t, type TextKey } from '../i18n';
import { aimAt } from '../sim/commander';
import type { Enemy } from '../sim/types';
import { resume } from './pause';
import { pickCatalyst, pickSkill } from './skillOffer';
import { summonStep } from './tutorialTap';

/** The keys as the panel lists them: the key's cap (`keyCap`), and its words' i18n key. */
export const KEY_LIST: readonly (readonly [cap: string, words: TextKey])[] = [
  ['comfort.key.space', 'comfort.key.summon'],
  ['U', 'comfort.key.upgrade'],
  ['1 2 3', 'comfort.key.cast'],
  ['1 2 3', 'comfort.key.pick'],
  ['S', 'comfort.key.speed'],
  ['P', 'comfort.key.pause'],
  ['Esc', 'comfort.key.close'],
];

/** A key's cap as printed: the space bar's in the player's language, the others as they are. */
export function keyCap(cap: string): string {
  return cap.startsWith('comfort.') ? t(cap as TextKey) : cap;
}

const DIGITS = ['Digit1', 'Digit2', 'Digit3'];

/** What the cast keys past the first throw at: `n` 1 (key 2) the live enemy nearest the wall,
 *  2 (key 3) the one with the most hit points left. Key 1 casts as a tap on the commander does. */
function target(g: Game, n: number): Enemy | null {
  const live = g.battle!.enemies.filter((e) => e.hp > 0);
  if (n === 1) return live.reduce<Enemy | null>((a, e) => (!a || e.y > a.y ? e : a), null);
  return live.reduce<Enemy | null>((a, e) => (!a || e.hp > a.hp ? e : a), null);
}

/** A key pressed (its `KeyboardEvent.code`); whether the game took it. */
export function pressKey(g: Game, code: string): boolean {
  if (g.pause.open) {
    if (code !== 'KeyP' && code !== 'Escape') return false;
    resume(g);
    return true;
  }
  if (g.menu.visible) return code === 'Escape' && closePanel(g.menu);
  const b = g.battle;
  if (!b || !g.root.visible || g.session.ended) return false;
  const digit = DIGITS.indexOf(code);
  if (g.overlay.visible) {
    if (digit < 0) return false;
    const skill = b.choices?.[digit];
    const catalyst = b.catalystChoices?.[digit];
    if (skill) pickSkill(g, skill);
    else if (catalyst) pickCatalyst(g, b, catalyst);
    return !!(skill || catalyst);
  }
  if (digit === 0) return b.cast();
  if (digit > 0) {
    const at = aimAt(b, b.nextCast, target(g, digit));
    return at ? b.cast(at) : false;
  }
  if (code === 'Space') {
    // the first battle's summon step listens for the space bar itself (tutorialTap.ts)
    if (!summonStep(g)) g.hud.press('summon');
    return true;
  }
  if (code === 'KeyU') g.hud.press('upgrade');
  else if (code === 'KeyP') g.hud.press('pause');
  else if (code === 'KeyS') g.hud.faster();
  else return false;
  return true;
}

/** Taps a panel's close button over the home screen, when one shows; whether there was one. */
function closePanel(menu: Container): boolean {
  const close = menu.getChildByLabel('panel_close', true);
  if (!close?.visible) return false;
  close.emit('pointertap', { stopPropagation() {} } as never);
  return true;
}

/** Listens for the keys for the rest of the session; none with a modifier held, none repeated. */
export function listenKeys(g: Game): void {
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (pressKey(g, e.code)) e.preventDefault();
  });
}
