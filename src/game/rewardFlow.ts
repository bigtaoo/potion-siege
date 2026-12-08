// Which reward show plays for what, and its sounds. A claim on the home screen plays a chest
// (the shop's free chest, a chapter's chest, a star chest) or the crystals flying from the
// button; a potion bought, gifted or won by a stage plays the new potion's reveal; the result
// board's crystals roll up (view/Overlay.ts). The first battle shows none: its stage unlocks
// nothing and it ends on its own board (first-minute rule).

import { Text, type Container } from 'pixi.js';
import type { Game } from '../app';
import { CHEST_OPEN, starCue, UNLOCK, type Cue } from '../audio/cues';
import type { HeroKind } from '../sim/types';
import { reducedMotion } from '../view/media';
import { ChestShow } from '../view/reward/chestShow';
import type { ChestKind } from '../view/reward/chestArt';
import { GainShow } from '../view/reward/gainShow';
import { calmShow, type PurseTarget, type RewardCue } from '../view/reward/show';
import { UnlockShow } from '../view/reward/unlockShow';

/** What the shows use of the game. */
export type RewardTaps = Pick<Game, 'reward' | 'menu' | 'save' | 'audio' | 'homeUi'>;

/**
 * The sound each cue plays (S06's cues in audio/cues.ts). The chest's shake and the count roll
 * have no sound of their own: the open and the flying crystals carry them.
 */
export const REWARD_SOUNDS: Record<RewardCue, Cue | null> = {
  chestShake: null,
  chestOpen: CHEST_OPEN,
  gain: { id: 'crystal' },
  unlock: UNLOCK,
  star: starCue(0),
  count: null,
};

/** Plays a show's cue. */
export function rewardSound(g: Pick<Game, 'audio'>, cue: RewardCue): void {
  const c = REWARD_SOUNDS[cue];
  if (c) g.audio.cue(c);
}

/** The chest a claimed item opens, if it is one. */
export function chestOf(item: string): ChestKind | null {
  if (item === 'shop_chest') return 'free';
  if (item.startsWith('chapter_')) return 'chapter';
  if (item.startsWith('starChest_')) return 'star';
  return null;
}

/** Whether the shows play calm: the shake setting off, or left as the system's and the system
 *  asking for less motion. */
export function calm(g: Pick<Game, 'save'>): boolean {
  return calmShow(g.save.sound.shake, reducedMotion());
}

/** The purse in the top bar, looked up each frame: the home screen is built again under a show. */
function purseOf(g: Pick<Game, 'menu'>, before: number, after: number): PurseTarget {
  return {
    purse: () => g.menu.getChildByLabel('purse', true),
    count: () => {
      const c = g.menu.getChildByLabel('purseCount', true);
      return c instanceof Text ? c : null;
    },
    before,
    after,
  };
}

/**
 * The show for `crystals` claimed as `item`, the save already paid: from `from` (the menu's
 * units) for a button's crystals. Lands any show playing first. Only over the home screen.
 */
export function showClaim(g: RewardTaps, item: string, crystals: number, from: { x: number; y: number }): void {
  if (!g.menu.visible || crystals <= 0) return;
  const target = purseOf(g, g.save.crystals - crystals, g.save.crystals);
  const kind = chestOf(item);
  fitLayer(g);
  g.reward.play(kind ? new ChestShow(kind, crystals, target, calm(g)) : new GainShow(crystals, from, target, calm(g)));
}

/** The layer in the menu's units now (each frame keeps it so, rewardFrame), for a show from a
 *  point of the menu's. */
function fitLayer(g: Pick<Game, 'reward' | 'menu' | 'homeUi'>): void {
  g.reward.scale.copyFrom(g.menu.scale);
  const fit = g.homeUi.menuFit;
  if (fit) g.reward.layout(fit.w, fit.h);
}

/** A new potion's reveal, over the home screen. */
export function showUnlock(g: RewardTaps, kind: HeroKind): void {
  if (!g.menu.visible) return;
  fitLayer(g);
  g.reward.play(new UnlockShow(kind, calm(g)));
}

/** Potions a stage unlocked, revealed when the player is next on the home screen. */
const waiting = new WeakMap<object, HeroKind[]>();

/** Keeps `kinds` (a stage's unlocks) for the home screen's next entry. */
export function revealLater(g: object, kinds: readonly HeroKind[]): void {
  if (kinds.length === 0) return;
  waiting.set(g, [...(waiting.get(g) ?? []), ...kinds]);
}

/** On entering the home screen: the reveal of the first potion waiting (one show, never a
 *  queue; more than one at once is only a save from long ago, and the potions tab lists them). */
export function revealWaiting(g: RewardTaps): void {
  const kinds = waiting.get(g);
  if (!kinds) return;
  waiting.delete(g);
  showUnlock(g, kinds[0]);
}

/** The middle of the menu's page, where a claim with no button shows from. */
export function pageMiddle(g: Pick<Game, 'homeUi'>): { x: number; y: number } {
  const fit = g.homeUi.menuFit;
  return { x: (fit?.w ?? 0) / 2, y: (fit?.h ?? 0) / 2 };
}

/** Where `at` (a button tapped) stands in the menu's units, or the page's middle. */
export function claimFrom(g: Pick<Game, 'homeUi' | 'menu'>, at?: Container): { x: number; y: number } {
  return at && !at.destroyed ? g.menu.toLocal(at.getGlobalPosition()) : pageMiddle(g);
}

/** Each frame: the shows' layer scaled and laid out as the menu, its show on; a show still up
 *  when the home screen goes (a battle starts) lands at once. */
export function rewardFrame(g: Pick<Game, 'reward' | 'menu'>, m: { scale: number; w: number; h: number }, dt: number): void {
  g.reward.scale.set(m.scale);
  g.reward.layout(m.w, m.h);
  if (!g.menu.visible) g.reward.skip();
  g.reward.update(dt);
}
