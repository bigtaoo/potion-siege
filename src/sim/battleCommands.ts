// The player's commands that change the field and the skill picks: a summon, a 强化's offer, a
// move or merge, a reroll and a pick. Battle.apply runs them; split from battle.ts. Each draws
// from the battle's dice exactly as it did there, so a replay plays the same battle.

import type { Battle } from './battle';
import { K } from './field';
import { pm, times } from './math/fixed';
import { pick } from './math/pick';
import { mergedKind } from './mergeKind';
import { catalyzed } from './tower';
import { fixedMods } from './fixedMods';
import { mods, rollChoices, type SkillId } from './skills';
import { BALANCE, type HeroKind } from './types';

const C = BALANCE.commander;

export function doSummon(b: Battle): boolean {
  if (!b.canSummon()) return false;
  if (b.giftOwed()) (b.gifted++, (b.giftFrom = b.time));
  else if (b.freed < (b.setup.freeSummons ?? 0)) b.freed++;
  else b.gold -= b.summonCost();
  const slot = pick(b.summonRng, b.freeSlots());
  b.summons++;
  b.slots[slot] = { id: b.nextId++, kind: pick(b.summonRng, b.setup.lineup), star: 1, slot, cooldown: K.summonCooldown };
  b.events.push({ type: 'summon', slot });
  if (b.summons % C.summonsPerCell === 0 && b.built < C.extraCells) {
    const cell = pick(b.summonRng, b.buildable());
    b.open[cell] = true;
    b.built++;
    b.events.push({ type: 'cellOpen', slot: cell, last: b.built === C.extraCells });
  }
  return true;
}

export function doUpgrade(b: Battle): boolean {
  if (!b.canUpgrade()) return false;
  const cost = b.upgradeCost();
  if (!b.offer('upgrade')) return false;
  b.gold -= cost;
  b.upgrades++;
  return true;
}

export function doMove(b: Battle, from: number, to: number): boolean {
  const a = b.slots[from];
  if (b.paused || !a || from === to || !b.isOpen(to)) return false;
  if (!b.slots[to]) {
    b.slots[to] = { ...a, slot: to };
    b.slots[from] = null;
    return true;
  }
  if (!b.canMerge(from, to)) return false;
  const star = a.star + 1;
  // the merged hero is a new one: its sky-strike count starts over
  b.shotCount.delete(a.id);
  b.shotCount.delete(b.slots[to]!.id);
  b.slots[from] = null;
  const kind = mergedKind(b.summonRng, a.kind, b.setup.lineup);
  b.slots[to] = { id: b.nextId++, kind, star, slot: to, cooldown: K.summonCooldown };
  if (b.merges++ === 0) b.giftFrom = b.time;
  b.events.push({ type: 'merge', slot: to, star, kind });
  if (star === BALANCE.maxStar) b.offer('ultimate', kind);
  return true;
}

export function doReroll(b: Battle): boolean {
  if (!b.canReroll()) return false;
  b.choices = rollCards(b, b.offerFocus, b.choices ?? []);
  b.rerolled = true;
  return true;
}

export function doChoose(b: Battle, id: SkillId): boolean {
  if (!b.choices?.includes(id)) return false;
  b.skills[id]++;
  if (id === 'wallRepair') {
    b.wallMax = times(b.wallMax, 1000 + pm(BALANCE.skills.wallMax));
    b.wall = Math.min(b.wallMax, b.wall + times(b.wallMax, pm(BALANCE.skills.wallRepair)));
  }
  b.mods = catalyzed(mods(b.skills, b.perks), b.catalysts);
  b.fixed = fixedMods(b.mods, b.setup);
  b.choices = null;
  return true;
}

/** Three skill cards from the card dice, leaning to `focus`, none of `exclude`. */
export function rollCards(b: Battle, focus?: HeroKind, exclude: readonly SkillId[] = []): SkillId[] {
  const fielded = new Set(b.slots.flatMap((h) => (h ? [h.kind] : [])));
  return rollChoices(b.cardRng, b.skills, fielded, b.setup.heroLevels, focus, exclude, b.setup.modifiers?.banned);
}
