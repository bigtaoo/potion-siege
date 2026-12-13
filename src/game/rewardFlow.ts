// Which reward show plays for what, and its sounds. A claim on the home screen plays a chest
// (the shop's free chest, a chapter's chest, a star chest) or the crystals flying from the
// button; a potion bought, gifted or won by a stage plays the new potion's reveal; the result
// board's crystals roll up (view/Overlay.ts). The first battle shows none: its stage unlocks
// nothing and it ends on its own board (first-minute rule). The shows are a chunk of their own
// (view/reward/claimShows.ts), fetched after the first frame (prefetch.ts); a claim made before it
// is in plays its show once it comes, and none if it does not (the save is paid either way).

import { Text, type Container } from 'pixi.js';
import type { Game } from '../app';
import { CHEST_OPEN, starCue, UNLOCK, type Cue } from '../audio/cues';
import type { HeroKind } from '../sim/types';
import { reducedMotion } from '../view/media';
import { lazyChunk } from '../core/lazyChunk';
import type { ChestKind } from '../view/reward/chestArt';
import { calmShow, type PurseTarget, type RewardCue, type Show } from '../view/reward/show';

/** The claim shows' chunk. */
export const showCode = lazyChunk(() => import('../view/reward/claimShows'));

type Shows = typeof import('../view/reward/claimShows');

/** Plays the show `make` builds over the home screen: now when the chunk is in, else when it comes
 *  if the home screen is still up. */
function playShow(g: RewardTaps, make: (m: Shows) => Show): void {
  const play = (m: Shows) => {
    if (!g.flow.home) return;
    fitLayer(g);
    g.reward.play(make(m));
  };
  if (showCode.mod) play(showCode.mod);
  else void showCode.load().then(play, () => {});
}

/** What the shows use of the game. */
export type RewardTaps = Pick<Game, 'reward' | 'menu' | 'flow' | 'save' | 'audio' | 'homeUi'>;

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

/** The purse in the top bar, looked up each frame: the home screen is built again under a show.
 *  Its amounts follow the save: crystals spent or paid while the show plays (with no tap to
 *  land it) move both ends, so the count it writes never goes stale. */
function purseOf(g: Pick<Game, 'menu' | 'save'>, crystals: number): PurseTarget {
  return {
    purse: () => g.menu.getChildByLabel('purse', true),
    count: () => {
      const c = g.menu.getChildByLabel('purseCount', true);
      return c instanceof Text ? c : null;
    },
    get before() {
      return g.save.crystals - crystals;
    },
    get after() {
      return g.save.crystals;
    },
  };
}

/**
 * The show for `crystals` claimed as `item`, the save already paid: from `from` (the menu's
 * units) for a button's crystals. Lands any show playing first. Only over the home screen.
 */
export function showClaim(g: RewardTaps, item: string, crystals: number, from: { x: number; y: number }): void {
  if (!g.flow.home || crystals <= 0) return;
  const target = purseOf(g, crystals);
  const kind = chestOf(item);
  playShow(g, (m) => (kind ? new m.ChestShow(kind, crystals, target, calm(g)) : new m.GainShow(crystals, from, target, calm(g))));
}

/** The layer in the menu's units now (each frame keeps it so, rewardFrame), for a show from a
 *  point of the menu's. */
export function fitLayer(g: Pick<Game, 'reward' | 'menu' | 'homeUi'>): void {
  g.reward.scale.copyFrom(g.menu.scale);
  const fit = g.homeUi.menuFit;
  if (fit) g.reward.layout(fit.w, fit.h);
}

/** A new potion's reveal, over the home screen. */
export function showUnlock(g: RewardTaps, kind: HeroKind): void {
  if (!g.flow.home) return;
  playShow(g, (m) => new m.UnlockShow(kind, calm(g)));
}

/** Keeps `kinds` (a stage's unlocks) in the save for the home screen's next entry, so a reload
 *  on the result board or battles in a row (下一关) still reveal them when the player is home.
 *  The caller stores the save. */
export function revealLater(g: Pick<Game, 'save'>, kinds: readonly HeroKind[]): void {
  for (const k of kinds) if (!g.save.reveal.includes(k)) g.save.reveal.push(k);
}

/** On entering the home screen: the reveal of the first potion waiting (one show, never a
 *  queue; more than one at once is only a long run of battles, and the potions tab lists them).
 *  A potion no longer open (a rebrew since) is not revealed. */
export function revealWaiting(g: RewardTaps & Pick<Game, 'store'>): void {
  if (g.save.reveal.length === 0) return;
  const kind = g.save.reveal.find((k) => g.save.unlocked.includes(k));
  g.save.reveal = [];
  g.store();
  if (kind) showUnlock(g, kind);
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
 *  when the home screen goes (a battle starts) lands at once, and one under the pause panel
 *  holds still until the pause closes. */
export function rewardFrame(g: Pick<Game, 'reward' | 'flow' | 'pause'>, m: { scale: number; w: number; h: number }, dt: number): void {
  g.reward.scale.set(m.scale);
  g.reward.layout(m.w, m.h);
  if (!g.flow.home) g.reward.skip();
  if (!g.pause.open) g.reward.update(dt);
}
