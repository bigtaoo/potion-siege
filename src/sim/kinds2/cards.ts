// What S18's potions' cards are and what levelling them opens (ref/design/s18-units-batch1.md, 五),
// laid into skills.ts's tables when this chunk comes in: till then the main chunk knows their
// names only, and its rolls leave them out.

import { KINDS2_IDS, type Kind2 } from '../kinds2Hooks';
import { K2_CARDS, k2Names, type K2SkillId } from '../kinds2Skills';
import { DEFS, late, MILESTONES, type Milestone, type SkillDef } from '../skills';

/** What each card is (skills.ts's DEFS); umbra's reap is the one rare taken twice. */
export function k2Defs(): Record<K2SkillId, SkillDef> {
  const out = {} as Record<K2SkillId, SkillDef>;
  for (const hero of KINDS2_IDS) {
    const [d, c, r, e, l] = k2Names(hero) as [K2SkillId, K2SkillId, K2SkillId, K2SkillId, K2SkillId];
    out[d] = out[c] = { max: 3, hero, rarity: 'common' };
    out[r] = { max: hero === 'umbra' ? 2 : 1, hero, rarity: 'rare' };
    out[e] = { max: 1, hero, rarity: 'epic' };
    out[l] = { max: 1, hero, with: K2_CARDS[hero][4], rarity: 'legend' };
  }
  return out;
}

/** What levelling each opens: its Lv 5 card, its perk at Lv 10 (tide's soak slows more, stone's
 *  stun holds longer, umbra hits harder), Lv 15's card, the recipe at Lv 20, then the late perks. */
export function k2Milestones(): Record<Kind2, Milestone[]> {
  const out = {} as Record<Kind2, Milestone[]>;
  for (const k of KINDS2_IDS) {
    const [, , r, e, l] = k2Names(k) as [K2SkillId, K2SkillId, K2SkillId, K2SkillId, K2SkillId];
    out[k] = [{ level: 5, skill: r }, { level: 10, perk: `${k}Plus` }, { level: 15, skill: e }, { level: 20, skill: l }, ...late(k)];
  }
  return out;
}

Object.assign(DEFS, k2Defs());
Object.assign(MILESTONES, k2Milestones());
