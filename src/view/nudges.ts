// The home screen's nudges, as plain rules over the save: which tabs get a red dot, when the
// daily challenge starts showing, and the stage the codex quotes an enemy's numbers for.

import { paceHeld } from '../sim/buyPace';
import { affordablePick } from './home/potionPick';
import { openWorkshop } from '../sim/workshopOpen';
import { nextTier, TRACK_IDS, trackReady } from '../sim/achievements';
import { CHAPTER_COUNT, chestWaiting } from '../sim/chapters';
import { guideLeft } from '../sim/guide';
import { chestReady, heroUnlocked, maxStage, unlockPrice, workshopCost, type MetaSave, type SeenTab, type WorkshopId } from '../sim/meta';
import { reach } from '../sim/rebrew';
import { anyStarChestWaiting } from '../sim/starChest';
import { HERO_KINDS, LINEUP, type EnemyKind, type HeroKind } from '../sim/types';
import { ownStage } from '../sim/waves';

// The red dots. A dot means "something here can be claimed or bought right now" and, past the
// daily claims, only once: the potions tab while one of the four fielded potions can level up
// (the core loop, so it stays lit) or a new potion has joined the reserve; the workshop, codex
// and shop tabs once for each new thing they offer (an upgrade level that became affordable, an
// achievement tier reached, today's chest, a potion for sale) until that tab has been open; the
// battle tab while a chapter chest waits. A mid-game home then shows one or two at a time.
// None of the buys lights a dot while the first battles' pace holds them back (sim/buyPace.ts).
// While the one-time upgrade pointer is up (the first home screens, where every tab has
// something), the potions tab it points at is the only one lit; the others light once it is done.

/** The fielded potion to level up with the crystals at hand: the potions tab's recommended one
 *  (view/home/potionPick.ts), so its tag and the hands mark the same card; a benched one never,
 *  as its levels do not fight. */
export function lineupUpgrade(m: MetaSave): HeroKind | null {
  return affordablePick(m);
}

/** One of the four fielded potions can level up with the crystals at hand, and the first
 *  battles' pace (sim/buyPace.ts) lets a buy through. */
export function canUpgradeLineup(m: MetaSave): boolean {
  return !paceHeld(m) && lineupUpgrade(m) !== null;
}

/** A workshop level the crystals at hand pay for, the pace letting a buy through. */
function workshopBuy(m: MetaSave, id: WorkshopId): boolean {
  const cost = workshopCost(id, m.workshop[id]);
  return cost !== null && cost <= m.crystals && !paceHeld(m);
}

/** What a tab's dot can be about, a key each: the things there to claim or buy now, or with
 *  `ready` false every one that could come up as things stand (a key outside those is stale). */
export function dotKeys(m: MetaSave, tab: SeenTab, today: string, ready = true): string[] {
  if (tab === 'potions') return HERO_KINDS.filter((k) => !LINEUP.includes(k) && (!ready || heroUnlocked(m, k))).map((k) => `new:${k}`);
  if (tab === 'workshop') {
    return openWorkshop(m).filter((id) => (ready ? workshopBuy(m, id) : workshopCost(id, m.workshop[id]) !== null)).map((id) => `${id}:${m.workshop[id]}`);
  }
  if (tab === 'codex') return TRACK_IDS.filter((id) => (ready ? trackReady(m, id) : nextTier(m, id) !== null)).map((id) => `${id}:${nextTier(m, id)}`);
  const chest = !ready || chestReady(m, today) ? [`chest:${today}`] : [];
  const unlocks = HERO_KINDS.filter((k) => {
    const price = unlockPrice(k);
    return price !== null && !heroUnlocked(m, k) && (!ready || price <= m.crystals);
  });
  return [...chest, ...unlocks.map((k) => `unlock:${k}`)];
}

/** The tab offers something it has not offered while it was open. */
export function newOnTab(m: MetaSave, tab: SeenTab, today: string): boolean {
  const seen = m.seen[tab] ?? [];
  return dotKeys(m, tab, today).some((k) => !seen.includes(k));
}

/** The tab is open: what it offers now is seen, and keys that can no longer come up are
 *  dropped. True when that changed the save. */
export function markSeen(m: MetaSave, tab: SeenTab, today: string): boolean {
  const old = m.seen[tab] ?? [];
  const could = new Set(dotKeys(m, tab, today, false));
  const next = [...new Set([...old.filter((k) => could.has(k)), ...dotKeys(m, tab, today)])];
  if (next.length === old.length && next.every((k, i) => k === old[i])) return false;
  m.seen[tab] = next;
  return true;
}

/** A chapter's one-time chest, or a star chest, waits to be opened. */
export function anyChestWaiting(m: MetaSave): boolean {
  for (let ch = 1; ch <= CHAPTER_COUNT; ch++) if (chestWaiting(m, ch)) return true;
  return anyStarChestWaiting(m);
}

/** The nav bar's dots, tab by tab (the tab already open gets none); `pointing` while the
 *  upgrade pointer is up, which leaves only the potions dot. */
export function navDots(m: MetaSave, today: string, pointing = false): Record<SeenTab | 'battle', boolean> {
  const potions = canUpgradeLineup(m) || newOnTab(m, 'potions', today);
  if (pointing) return { potions, workshop: false, codex: false, shop: false, battle: false };
  return {
    potions,
    workshop: newOnTab(m, 'workshop', today),
    codex: newOnTab(m, 'codex', today),
    shop: newOnTab(m, 'shop', today),
    battle: anyChestWaiting(m),
  };
}

/** Stages to clear before the daily challenge is offered: by then the player has merged,
 *  picked skills and met a new enemy kind, and the challenge (two stages past the furthest one
 *  won) is a stretch rather than a wall. */
export const CHALLENGE_AFTER = 3;

/** The daily challenge is offered: enough stages won, or it was played already (a save from
 *  before the gate keeps it). */
export function challengeOpen(m: MetaSave): boolean {
  return reach(m) >= CHALLENGE_AFTER || m.challenge.date !== '';
}

/** Stages to clear before a task asking for the challenge brings its banner out early: not
 *  in the first battles, where it offered stage 3 to a Lv1 lineup. */
export const CHALLENGE_TASK_AFTER = 2;

/** The battle tab shows today's challenge: once it is open, or while one of today's tasks asks
 *  for it (after the first stages), so that task can be done. */
export function challengeShown(m: MetaSave): boolean {
  return challengeOpen(m) || (m.cleared >= CHALLENGE_TASK_AFTER && m.daily.tasks.some((task) => task.id === 'challenge' && !task.claimed));
}

/** Runs and stages won before a won stage's result goes home first: until then its big button
 *  is the next stage, so battle 1 leads straight to battles 2 and 3. */
export const NEXT_UNTIL = 3;

/** The result of winning `stage` offers the next stage straight away; not while the one-time
 *  upgrade pointer waits, so the first win goes home to spend its crystals (Playgama players
 *  gave up stage 2 within seconds to get there), nor while the home guide's chapter for this run
 *  has steps left: going on past it skipped that chapter for good. */
export function offersNext(m: MetaSave, stage: number): boolean {
  return (m.runs < NEXT_UNTIL || m.cleared < NEXT_UNTIL) && stage < maxStage(m) && upgradeHintKind(m) === null && guideLeft(m).length === 0;
}

/** Runs before the daily login opens by itself on the home screen; its button and dot are
 *  there from the start. */
export const LOGIN_AFTER_RUNS = 2;

export function loginPops(m: MetaSave): boolean {
  return m.runs >= LOGIN_AFTER_RUNS;
}

/** The home screen's one-time pointer at a potion upgrade: after the first battle, won or
 *  lost, with crystals for one and the first battles' pace not holding buys back; the kind it
 *  points at is the recommended one (lineupUpgrade). */
export function upgradeHintKind(m: MetaSave): HeroKind | null {
  if (m.upgradeHint || m.runs < 1 || paceHeld(m)) return null;
  return lineupUpgrade(m);
}

/** The stage the codex quotes a kind's numbers for: the picked one, or the first it comes on
 *  for good when that is later (a debut flock is a scaled-down horde rush, not its numbers). */
export function codexStage(kind: EnemyKind, stage: number): number {
  return Math.max(stage, ownStage(kind));
}

/** Battles (counting the one being played) whose skill picks carry the "推荐" tag and the
 *  tapping hand (view/overlay/cardNudge.ts). */
export const TOP_PICK_UNTIL = 3;

export function topPick(m: MetaSave): boolean {
  return m.runs < TOP_PICK_UNTIL;
}

/** Seconds a later player sits still before a hand shows what to tap: on the home screen and a
 *  result, and on a lost result whose crystals pay for the step it lights (game/homeIdle.ts). */
export const IDLE_HINT = { home: 20, loss: 5 };

/** Seconds of quiet before the tapping hand on a result's way on, or null for none. The same first
 *  battles (the run already counted, a stage's own result) get it at once: a new player left alone
 *  on the first win's board did not see what to tap. Later, only with hints on (the settings
 *  switch), after IDLE_HINT. */
export function pointWait(m: MetaSave, lost: boolean, stage: boolean): number | null {
  if (stage && m.runs <= TOP_PICK_UNTIL) return 0;
  if (!m.sound.hints) return null;
  const step = lost ? lossStep(m) : null;
  return step === 'potions' || step === 'workshop' ? IDLE_HINT.loss : IDLE_HINT.home;
}

/** The one tip a lost battle's result singles out: a fielded potion's level the crystals now
 *  pay for, else a workshop level, else an easier stage once there is one; null when none of
 *  them is there to do. */
export function lossStep(m: MetaSave): 'potions' | 'workshop' | 'battle' | null {
  if (canUpgradeLineup(m)) return 'potions';
  if (openWorkshop(m).some((id) => workshopBuy(m, id))) return 'workshop';
  return m.stage > 1 ? 'battle' : null;
}

/** A lost battle's tips, the one to do now first: the easier stage only once there is one. */
export function lossTips(m: MetaSave): ('potions' | 'workshop' | 'battle')[] {
  const ready = lossStep(m);
  const all = (['potions', 'workshop', 'battle'] as const).filter((tab) => tab !== 'battle' || m.stage > 1);
  return ready ? [ready, ...all.filter((tab) => tab !== ready)] : all;
}
