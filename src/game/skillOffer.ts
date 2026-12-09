// A skill offer on screen (the 强化's pick, a boss's, an ultimate's): its cards, the rewarded
// refresh of them, and the pick that takes them away. Split from app.ts.

import type { Game } from '../app';
import { t } from '../i18n';
import type { Battle } from '../sim/battle';
import { addProgress } from '../sim/daily';
import { suggestSkill } from '../sim/suggest';
import type { CatalystId } from '../sim/tower';
import { topPick } from '../view/nudges';

export function showSkills(g: Game, b: Battle): void {
  // no ad in the tutorial's first pick: it is there to teach the cards
  const canReroll = b.canReroll() && !g.autoplay && !g.session.tutorial && g.platform.rewardedAvailable();
  if (canReroll) g.session.tracker?.onRerollOffer();
  const title = t(b.choiceReason === 'ultimate' ? 'ultimatePick' : b.choiceReason === 'boss' ? 'bossPick' : 'upgradePick');
  const choices = b.choices ?? [];
  const top = !g.autoplay && topPick(g.save) ? suggestSkill(b, choices) : null;
  g.flow.go('offer');
  g.overlay.showSkills(choices, b.skills, title, (id) => pickSkill(g, id), canReroll ? () => void reroll(g, b) : null, top);
}

/** The rewarded refresh: a new set of cards for the waiting offer. */
async function reroll(g: Game, b: Battle): Promise<void> {
  const ok = await g.watch();
  g.session.tracker?.onRerollResult(ok);
  if (ok) b.reroll();
  else b.apply({ type: 'noReroll' }); // one offer of the ad per pick, even when it failed
  if (b.choices && g.overlay.visible) showSkills(g, b);
}

export function pickSkill(g: Game, id: Parameters<Battle['choose']>[0]): void {
  if (g.battle?.choices) {
    g.session.tracker?.onSkillPick(id, g.battle.choices);
    if (!g.autoplay) addProgress(g.save, 'skill');
    g.audio.play('levelup');
  }
  g.battle?.choose(id);
  g.overlay.hide();
  // a pick made under a chapter card took the card down with it: the battle plays on
  if (g.flow.is('offer', 'card')) g.flow.go('battle');
}

/** The tower's catalyst pick on screen (sim/tower.ts). */
export function showCatalysts(g: Game, b: Battle): void {
  g.flow.go('offer');
  g.overlay.showCatalysts(b.catalystChoices ?? [], b.catalysts, (id) => pickCatalyst(g, b, id));
}

export function pickCatalyst(g: Game, b: Battle, id: CatalystId): void {
  g.audio.play('levelup');
  b.apply({ type: 'catalyst', id });
  g.overlay.hide();
  if (g.flow.is('offer', 'card')) g.flow.go('battle');
}
