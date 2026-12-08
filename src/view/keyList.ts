// The desktop keys as the play and access panel lists them (view/home/comfortPanel.ts); what
// each does is in game/keys.ts. Apart from it so the home screen's chunk takes no battle code.

import { t, type TextKey } from '../i18n';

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
