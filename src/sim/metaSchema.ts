// The save kept between battles: its shape, a new player's defaults and the reading of a stored
// one, old formats and broken fields included. Pure data; the shell loads and stores it.

import { newAchievements, parseAchievements, type AchievementSave } from './achievements';
import { newChallenge, parseChallenge, type ChallengeSave } from './challenge';
import { newEndless, parseEndless, type EndlessSave } from './endless';
import { newDaily, parseDaily, type DailySave } from './daily';
import { newStars, parseStars, type StarSave } from './stars';
import { newStarChests, parseStarChests } from './starChest';
import { unlockLevel } from './heroUnlock';
import { newWelcome, parseWelcome, type WelcomeSave } from './welcome';
import { carry, int } from './parse';
import { chapterOf } from './chapters';
import { parseGuide } from './guide';
import { newAlchemy, parseAlchemy, type AlchemySave } from './alchemySave';
import { reach } from './rebrew';
import { newSound, parseSound, type SoundSave } from './soundSave';
import { newSweep, parseSweep, type SweepSave } from './sweepSave';
import { newCardSave, parseCards, type CardSave } from './cardSave';
import { newRunes, parseRunes, type RuneSave } from './runeSave';
import { newIap, parseIap, type IapSave } from './iapSave';
import { floorUnlocks, heroUnlocked, stageUnlocks } from './roster';
import { BALANCE, HERO_KINDS, LINEUP, type HeroKind } from './types';

/** The save's format. A build reading a save of a higher version (an OTA rollback) keeps what it
 *  does not know and never lowers what the newer one may allow higher (cleared, hero levels). */
export const SAVE_VERSION = 5;

export const WORKSHOP_IDS = ['wall', 'startGold', 'crystals', 'lab'] as const;
export type WorkshopId = (typeof WORKSHOP_IDS)[number];

export interface MetaSave {
  /** The highest SAVE_VERSION that wrote this save. */
  v: number;
  crystals: number;
  /** 1-based level of each hero kind. */
  heroes: Record<HeroKind, number>;
  workshop: Record<WorkshopId, number>;
  /** Highest stage won; stage `cleared + 1` is the furthest one open. */
  cleared: number;
  /** The stage the next battle is fought on. */
  stage: number;
  bestWave: number;
  runs: number;
  daily: DailySave;
  /** Potions unlocked beyond the starting four, by a stage cleared or bought. */
  unlocked: HeroKind[];
  /** Potions a stage unlocked whose reveal has not played yet: shown on the home screen next,
   *  even after a reload (game/rewardFlow.ts). */
  reveal: HeroKind[];
  /** The four potions taken into battle, all unlocked. */
  lineup: HeroKind[];
  shop: ShopSave;
  /** The first-battle tutorial was finished or skipped, and does not show again. */
  tutorial: boolean;
  /** The home screen's one-time pointer at the first affordable potion upgrade was seen. */
  upgradeHint: boolean;
  /** The home screens' guided steps and one-time battle words done or skipped (guide.ts). */
  guide: string[];
  challenge: ChallengeSave;
  /** The welcome week's gifts (welcome.ts). */
  welcome: WelcomeSave;
  /** Endless mode's best wave and the milestones it has paid. */
  endless: EndlessSave;
  /** The settings' music and sound effects switches and volumes, screen shake, vibration and
   *  idle hints (soundSave.ts). */
  sound: SoundSave;
  achievements: AchievementSave;
  /** The chapters whose one-time crystal chest has been opened. */
  chapterChests: number[];
  /** Star chest tiers opened per chapter (starChest.ts). */
  starChests: number[];
  /** What a home tab's red dot was about when the tab was last open, by tab: keys of the
   *  things it offered (view/nudges.ts), so the same thing does not light the dot again. */
  seen: Partial<Record<SeenTab, string[]>>;
  /** Best stars per stage, normal and hard, and the hard mode switch (stars.ts). */
  stars: StarSave;
  /** Losses in a row on stages 1-3, reset by a win there (lossStreak.ts). */
  lossStreak: number;
  /** The brewing rack, replays and stuck stages (alchemySave.ts). */
  alchemy: AlchemySave;
  /** Today's sweeps of three-star stages and the ads that bought more (sweep.ts). */
  sweep: SweepSave;
  /** Potion cards, shards, pity counts and chests waiting to open (cardSave.ts, v3). */
  cards: CardSave;
  /** Runes: the bag, each potion's three slots, drops not rolled yet (runeSave.ts, S19). */
  runes: RuneSave;
  /** Purchases: permanent products owned, orders granted and not yet sent (iapSave.ts, S21, v5). */
  iap: IapSave;
  /** Events and the pass (S20, v4): parsed in the live chunk (sim/live/liveSave.ts); carried here as stored. */
  live?: unknown;
}

/** The home tabs whose dot lights once per new thing. */
export const SEEN_TABS = ['potions', 'workshop', 'codex', 'shop'] as const;
export type SeenTab = (typeof SEEN_TABS)[number];

/** The shop's daily freebies, by local calendar day as in `daily`. */
export interface ShopSave {
  /** The day the free chest was last opened. */
  chestDay: string;
  /** The day `ads` counts for. */
  adDay: string;
  /** Rewarded ads watched for crystals on `adDay`. */
  ads: number;
}

export function newMeta(): MetaSave {
  return {
    v: SAVE_VERSION,
    crystals: 0,
    heroes: Object.fromEntries(HERO_KINDS.map((k) => [k, 1])) as Record<HeroKind, number>,
    workshop: { wall: 0, startGold: 0, crystals: 0, lab: 0 },
    cleared: 0,
    stage: 1,
    bestWave: 0,
    runs: 0,
    daily: newDaily(),
    unlocked: [],
    reveal: [],
    lineup: [...LINEUP],
    shop: { chestDay: '', adDay: '', ads: 0 },
    tutorial: false,
    upgradeHint: false,
    guide: [],
    challenge: newChallenge(),
    welcome: newWelcome(),
    endless: newEndless(),
    sound: newSound(),
    achievements: newAchievements(),
    chapterChests: [],
    starChests: newStarChests(),
    seen: {},
    stars: newStars(),
    lossStreak: 0,
    alchemy: newAlchemy(),
    sweep: newSweep(),
    cards: newCardSave(),
    runes: newRunes(),
    iap: newIap(),
  };
}

/** Reads a stored save, filling in anything missing or broken; the old save (bestWave and runs
 *  only) becomes a fresh one that keeps those two. Fields it does not know are kept as stored. */
export function parseMeta(raw: string | null): MetaSave {
  const M = BALANCE.meta;
  const out = newMeta();
  let data: Record<string, unknown> = {};
  try {
    const v: unknown = JSON.parse(raw ?? '{}');
    if (v && typeof v === 'object') data = v as Record<string, unknown>;
  } catch {
    return out;
  }
  const v = int(data.v, 0, Number.MAX_SAFE_INTEGER, 0);
  out.v = Math.max(SAVE_VERSION, v);
  // a newer build may have more stages or a higher level cap: this one keeps what it wrote
  const newer = v > SAVE_VERSION;
  const heroes = (data.heroes ?? {}) as Record<string, unknown>;
  const workshop = (data.workshop ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(out.heroes) as HeroKind[]) out.heroes[k] = int(heroes[k], 1, newer ? Number.MAX_SAFE_INTEGER : M.heroMax, 1);
  for (const k of WORKSHOP_IDS) out.workshop[k] = int(workshop[k], 0, M.workshop[k].max, 0);
  out.crystals = int(data.crystals, 0, Number.MAX_SAFE_INTEGER, 0);
  out.cleared = int(data.cleared, 0, newer ? Number.MAX_SAFE_INTEGER : M.stageCount, 0);
  out.stage = int(data.stage, 1, maxStage(out), 1);
  out.bestWave = int(data.bestWave, 0, 999, 0);
  out.runs = int(data.runs, 0, Number.MAX_SAFE_INTEGER, 0);
  out.daily = parseDaily(data.daily);
  // a save from before a potion could be unlocked gets what its cleared stages have earned, at
  // the level a first clear would have given it (from the potions it had open, not each other)
  const unlocked = Array.isArray(data.unlocked) ? data.unlocked : [];
  for (const k of HERO_KINDS) if (!LINEUP.includes(k) && unlocked.includes(k)) out.unlocked.push(k);
  const earned = stageUnlocks(out.cleared).filter((k) => !out.unlocked.includes(k));
  for (const k of earned) out.heroes[k] = unlockLevel(out, k);
  out.unlocked = HERO_KINDS.filter((k) => out.unlocked.includes(k) || earned.includes(k));
  const reveal = Array.isArray(data.reveal) ? data.reveal : [];
  // in the order they were unlocked, each once, open ones only
  out.reveal = out.unlocked.filter((k) => reveal.includes(k)).sort((a, b) => reveal.indexOf(a) - reveal.indexOf(b));
  // a broken lineup falls back to the starting four
  const lineup = (Array.isArray(data.lineup) ? data.lineup : []).filter((k, i, a): k is HeroKind => HERO_KINDS.includes(k) && heroUnlocked(out, k) && a.indexOf(k) === i);
  if (lineup.length === LINEUP.length) out.lineup = lineup;
  const shop = (data.shop ?? {}) as Record<string, unknown>;
  if (typeof shop.chestDay === 'string') out.shop.chestDay = shop.chestDay;
  if (typeof shop.adDay === 'string') out.shop.adDay = shop.adDay;
  out.shop.ads = int(shop.ads, 0, BALANCE.shop.adsPerDay, 0);
  // a save from before the tutorial that has played already knows the game
  out.tutorial = data.tutorial === undefined ? out.runs > 0 : data.tutorial === true;
  out.upgradeHint = data.upgradeHint === undefined ? out.runs > 0 : data.upgradeHint === true;
  out.guide = parseGuide(data.guide, out.runs);
  out.challenge = parseChallenge(data.challenge);
  out.welcome = parseWelcome(data.welcome, out.runs);
  out.endless = parseEndless(data.endless);
  // a tower floor reached before it unlocked a potion (S18's batch 2) gives it now, as reaching it would
  const towered = floorUnlocks(out.endless.best).filter((k) => !out.unlocked.includes(k));
  for (const k of towered) out.heroes[k] = unlockLevel(out, k);
  out.unlocked = HERO_KINDS.filter((k) => out.unlocked.includes(k) || towered.includes(k));
  out.sound = parseSound(data.sound);
  out.alchemy = parseAlchemy(data.alchemy);
  out.achievements = parseAchievements(data.achievements, reach(out));
  // a save from before chapters keeps the chests of the chapters it finished for the home
  // screen to open
  const chests = Array.isArray(data.chapterChests) ? data.chapterChests : [];
  out.chapterChests = [...new Set(chests.map(Number))].filter((c) => Number.isInteger(c) && c >= 1 && c <= chapterOf(M.stageCount)).sort((a, b) => a - b);
  out.starChests = parseStarChests(data.starChests);
  const seen = (data.seen ?? {}) as Record<string, unknown>;
  for (const tab of SEEN_TABS) {
    const keys = seen[tab];
    if (Array.isArray(keys)) out.seen[tab] = keys.filter((k): k is string => typeof k === 'string').slice(0, 64);
  }
  out.stars = parseStars(data.stars, reach(out));
  out.lossStreak = int(data.lossStreak, 0, 99, 0);
  out.sweep = parseSweep(data.sweep);
  // a save from before cards (v2) that has played gets its potions' next level of cards, once
  out.cards = parseCards(data.cards, out, (k) => heroUnlocked(out, k), v);
  out.runes = parseRunes(data.runes);
  out.iap = parseIap(data.iap);
  const live = data.live;
  if (live && typeof live === 'object' && !Array.isArray(live)) out.live = live;
  // only a newer build's save has fields worth keeping; this build's own junk is dropped as before
  return newer ? carry(data, out) : out;
}

/** The furthest stage open to play. */
/** A stage's first clear: the next one opens and is chosen. */
export function clearStage(m: MetaSave, stage: number): void {
  m.cleared = stage;
  m.stage = maxStage(m);
}

/** A rebrew starts the climb again from stage 1. */
export function restartClimb(m: MetaSave): void {
  m.cleared = 0;
  m.stage = 1;
}

export function maxStage(m: MetaSave): number {
  return Math.min(BALANCE.meta.stageCount, m.cleared + 1);
}

