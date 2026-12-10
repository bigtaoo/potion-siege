// The cards of S18's potions (tide, stone, umbra: ref/design/s18-units-batch1.md), built from one
// short table so the main chunk carries each name once. A potion's five, in this order: its damage
// card, its second plain card (common, three times), its Lv 5 card (rare), its Lv 15 card (epic) and
// its Lv 20 recipe (legend), which also needs the potion named last. What each card is and what
// levelling opens come with the potions' chunk (sim/kinds2/cards.ts).

import { KINDS2_IDS, type Kind2 } from './kinds2Hooks';

export const K2_CARDS = {
  tide: ['Reach', 'Surge', 'Riptide', 'Storm', 'lightning'],
  stone: ['Reach', 'Tremor', 'Shatter', 'Volcano', 'fire'],
  umbra: ['Hex', 'Reap', 'Night', 'Twilight', 'light'],
  amber: ['Aura', 'Seal', 'Heart', 'Elektron', 'lightning'],
  comet: ['Reach', 'Twin', 'Crater', 'Chart', 'light'],
  charm: ['Time', 'Crowd', 'Brute', 'Requiem', 'umbra'],
} as const;
type Cards = typeof K2_CARDS;

export type K2SkillId = { [K in Kind2]: `${K}${'Damage' | Cards[K][0] | Cards[K][1] | Cards[K][2] | Cards[K][3]}` }[Kind2];

/** `kind`'s five cards in their order. */
export const k2Names = (kind: Kind2): K2SkillId[] => ['Damage', ...K2_CARDS[kind].slice(0, 4)].map((n) => `${kind}${n}` as K2SkillId);

/** The fifteen, tide's first: after every older card, so those keep their order in the rolls. */
export const K2_SKILL_IDS: readonly K2SkillId[] = KINDS2_IDS.flatMap(k2Names);
