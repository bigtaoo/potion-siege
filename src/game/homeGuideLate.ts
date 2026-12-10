// The home guide's one-time pointers after its three chapters (docs/onboarding-plan.md, "之后"):
// the first time a chapter's chest or a star chest waits, a new potion sits on the bench, or
// endless or hard mode opens, or the crystal sieve's first level pays once the chapters are
// over, or the season pass's medal or an event's pill first shows (S20), the hand points the way
// there once. A pointer with nothing to do
// yet just waits; one tap off its path counts it as gone round.

import { CHAPTER_COUNT, chestWaiting } from '../sim/chapters';
import { GUIDE_CHAPTERS, type GuideLater } from '../sim/guide';
import { endlessOpen } from '../sim/endless';
import { benched, workshopCost, type MetaSave } from '../sim/meta';
import { anyStarChestWaiting } from '../sim/starChest';
import { hardOpen } from '../sim/stars';
import { onTab, type Rule, type Where } from './guideRules';

/** A step in the chapters panel: the battle tab, its stage card, then `inner` in the panel. */
const inChapters = (inner: string) => (w: Where) => (w.panel === 'chapters' ? inner : w.panel ? null : w.tab === 'battle' ? 'stageCard' : 'tab_battle');
const chapters = (claim: string) => (act: string, arg: unknown) =>
  act === claim ? 'done' : (act === 'tab' && arg === 'battle') || (act === 'panel' && arg === 'chapters') ? 'path' : undefined;
const onBattle = (done: string) => (act: string, arg: unknown) => (act === done ? 'done' : act === 'tab' && arg === 'battle' ? 'path' : undefined);
const anyChapter = (m: MetaSave, test: (m: MetaSave, ch: number) => boolean) => Array.from({ length: CHAPTER_COUNT }, (_, i) => i + 1).some((ch) => test(m, ch));

/** Whether the live chunk put the pass's medal and an event's pill on the home screen (live/homeLive.ts). */
export const liveShown = { pass: false, events: false };

export const LATER_RULES: Record<GuideLater, Rule> = {
  chapterChest: {
    can: (m) => anyChapter(m, chestWaiting),
    aim: (_m, w) => inChapters('chapter_chest')(w),
    tap: chapters('claimChapter'),
  },
  starChest: {
    can: (m) => anyStarChestWaiting(m),
    aim: (_m, w) => inChapters('star_chest')(w),
    tap: chapters('claimStarChest'),
  },
  lineup: {
    can: (m) => benched(m).length > 0,
    aim: (_m, w) => onTab('potions', 'bench')(w),
    tap: (act, arg) => (act === 'lineup' ? 'done' : act === 'tab' && arg === 'potions' ? 'path' : undefined),
  },
  sieve: {
    can: (m) => m.runs > GUIDE_CHAPTERS.length && m.workshop.crystals === 0 && (workshopCost('crystals', 0) ?? Infinity) <= m.crystals,
    aim: (_m, w) => onTab('workshop', 'buy_crystals')(w),
    tap: (act, arg) => (act === 'workshop' && arg === 'crystals' ? 'done' : act === 'tab' && arg === 'workshop' ? 'path' : undefined),
  },
  endless: {
    can: (m) => endlessOpen(m),
    aim: (_m, w) => onTab('battle', 'endless')(w),
    tap: onBattle('endless'),
  },
  hard: {
    can: (m) => !m.stars.hardMode && anyChapter(m, hardOpen),
    aim: (_m, w) => onTab('battle', 'hardToggle')(w),
    tap: onBattle('hardMode'),
  },
  pass: {
    can: () => liveShown.pass,
    aim: (_m, w) => (w.panel ? null : 'top_pass'),
    tap: (act, arg) => (act === 'live' && arg === 'pass' ? 'done' : undefined),
  },
  events: {
    can: () => liveShown.events,
    aim: (_m, w) => onTab('battle', 'livePill')(w),
    tap: (act, arg) => (act === 'live' && arg === 'events' ? 'done' : act === 'tab' && arg === 'battle' ? 'path' : undefined),
  },
};
