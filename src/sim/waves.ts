// The wave plan: which enemies arrive in each wave and how tough they are.

import { ARMY, ARMY_FROM } from './armyHooks';
import { FP, ticks } from './math/fixed';
import type { Prng } from './math/prng';
import { DEBUT, debutsIn, firstElites, flock } from './debuts';
import { isHordeWave, joinHorde, rankAndFile } from './horde';
import { BALANCE, BOSS_KINDS, isBoss, type ArmyKind, type BossKind, type EnemyKind } from './types';

export interface Spawn {
  /** Ticks after the wave starts. */
  at: number;
  kind: EnemyKind;
  /** Hit points in FP units, already scaled for the wave. */
  hp: number;
  /** Permille of the usual kill gold: one of a bigger, weaker early crowd is worth less. */
  gold?: number;
  /** The gold-trimmed variant of an elite stage: tougher, bigger and worth more. */
  elite?: boolean;
  /** Permille of a usual enemy's wall bite, commander charge and on-kill bursts: one of the
   *  opening horde counts for a share of one (see `horde`). */
  heft?: number;
  /** Permille of its kind's radius, for its body on the field and in the hits (the horde's 0.8). */
  size?: number;
  /** Where it walks in, in world units: its x somewhere from x0 to x1, and `back` behind the top
   *  edge, so one of a rush comes down in rank and file instead of on its own at a random x. */
  lane?: { x0: number; x1: number; back: number };
}

/** What a stage (its chapter's theme and twists) or the daily challenge changes in the wave
 *  plan; absent fields plan as on a plain stage. */
export interface WaveMods {
  /** The waves a boss comes in. */
  bossWaves?: readonly number[];
  /** Shares of the walking crowd that are runners and brutes (the rest grunts). */
  mix?: { runner: number; brute: number };
  /** Share of the crowd that flies on top of the stage's own. */
  flyers?: number;
  /** Winders a wave on top of the stage's own. */
  winders?: number;
  /** Share of the crowd (bosses aside) that comes as elites. */
  elite?: number;
}

/** The boss of the chapter `stage` is in: the steam tank on stages 1-10, then a new one every
 *  ten stages; past the last of them they come round again. */
export function bossForStage(stage: number): BossKind {
  const chapter = Math.max(1, Math.ceil(stage / BALANCE.bosses.chapter));
  return BOSS_KINDS[(chapter - 1) % BOSS_KINDS.length];
}

/** The first stage of the chapter `kind` leads. */
function bossStage(kind: BossKind): number {
  return BOSS_KINDS.indexOf(kind) * BALANCE.bosses.chapter + 1;
}

/** The first stage each kind can turn up on: the flyer and the winder debut (debuts.ts) on
 *  stages 2 and 3, a few stages before they come for good. */
export const FIRST_STAGE: Record<EnemyKind, number> = {
  grunt: 1,
  runner: 1,
  brute: 1,
  boss: bossStage('boss'),
  flyer: DEBUT.flyer?.stage ?? BALANCE.flyer.stage,
  winder: DEBUT.winder?.stage ?? BALANCE.winder.stage,
  clock: bossStage('clock'),
  tripod: bossStage('tripod'),
  anvil: bossStage('anvil'),
  gear: bossStage('gear'),
  beacon: 25,
  // the army of chapters 2-5 debuts where sim/armyHooks.ts says
  ...(Object.fromEntries(Object.entries(ARMY_FROM).map(([k, v]) => [k, v.debut])) as Record<Exclude<ArmyKind, 'beacon'>, number>),
};

/** The first wave each kind can turn up in, on the stages it is on. */
/** The first wave the boss `kind` can come in on: the first of the boss waves of the first stage
 *  it leads. */
function firstBossWave(kind: BossKind): number {
  return Math.min(...bossWavesFor(bossStage(kind)));
}

export const FIRST_WAVE: Record<EnemyKind, number> = {
  grunt: 1,
  runner: 2,
  brute: 4,
  // a boss first turns up halfway through the first stage it leads, which on a short one
  // (waves.ramp) is earlier than the ten-wave `waves.bossWaves` says
  boss: firstBossWave('boss'),
  flyer: DEBUT.flyer?.wave ?? BALANCE.flyer.wave,
  winder: DEBUT.winder?.wave ?? BALANCE.winder.wave,
  clock: firstBossWave('clock'),
  tripod: firstBossWave('tripod'),
  anvil: firstBossWave('anvil'),
  gear: firstBossWave('gear'),
  mole: 2, shield: 2, mortar: 2, egg: 2, mite: 2, beacon: 1,
};

/** The stage `kind` comes on for good, from then on: its debut aside. */
export function ownStage(kind: EnemyKind): number {
  return kind === 'flyer' ? BALANCE.flyer.stage : kind === 'winder' ? BALANCE.winder.stage : (ARMY_FROM[kind]?.stage ?? FIRST_STAGE[kind]);
}

/** The first wave `kind` comes in on its own stage: its debut aside. */
export function ownWave(kind: EnemyKind): number {
  return kind === 'flyer' ? BALANCE.flyer.wave : kind === 'winder' ? BALANCE.winder.wave : (ARMY_FROM[kind]?.wave ?? FIRST_WAVE[kind]);
}

/** Whether `kind` can turn up on `stage` at all: a boss only in its own chapter, a debut kind on
 *  its debut stage and then from its own stage on. */
export function onStage(kind: EnemyKind, stage: number): boolean {
  return isBoss(kind) ? bossForStage(stage) === kind : stage >= ownStage(kind) || DEBUT[kind]?.stage === stage || ARMY_FROM[kind]?.debut === stage;
}

/** The share of a wave's crowd that flies, on this stage: none before the flyers' stage. */
export function flyerShare(stage: number): number {
  const f = BALANCE.flyer;
  return stage < f.stage ? 0 : Math.min(f.maxShare, f.share + f.shareStep * (stage - f.stage));
}

/** How many waves a stage runs: the first stages are short (`waves.ramp`) and grow into the full
 *  `waves.count`, so a new player's first battle is over in about two minutes instead of four and
 *  the battles lengthen as they earn them. Endless mode has no last wave and does not ask.
 *
 *  The first players we had numbers for (2026-10-16..11-27, ref/design/live-data-2026-11.md) left
 *  the ten-wave stage 1 two thirds of the way through, and every one of them left with the wall
 *  still whole: the stage was long and nothing was ever at stake. */
export function waveCount(stage: number): number {
  const w = BALANCE.waves;
  return w.ramp[stage - 1] ?? w.count;
}

/** The wave whose weight the boss of `wave` carries on `stage`. A short stage (`waves.ramp`)
 *  would otherwise end on its sixth step of a climb written for ten, with a boss the potions
 *  put down halfway up the field, so its last boss is `waves.rampCurve` of the way to the one
 *  the full-length stage would have sent: on stage 1, wave 6's boss weighs wave 9's.
 *
 *  That one number is the whole of the danger in the first battles. Every player we had numbers
 *  for (2026-10-16..11-27, ref/design/live-data-2026-11.md) left stage 1 with the wall at 100%,
 *  won or quit; a boss that walks the last stretch takes 15% of the wall a second (`wallHp`
 *  1000 against its `wallDps` 150), so reaching the wall at all is a drop the player sees.
 *  Pushing it further is not free: at a full 1 the crowd's own hit points climb with it and the
 *  bot's stage 1 falls from 98 wins in a hundred to 89. The crowd itself is never moved — a
 *  short stage sends wave 6's crowd on wave 6. */
export function bossHpWave(stage: number, wave: number): number {
  const count = waveCount(stage);
  const full = BALANCE.waves.count;
  if (count === full || wave !== count || count < 2) return wave;
  return count + Math.round(BALANCE.waves.rampCurve * (full - count));
}

/** The waves a boss comes in on `stage` before any twist or challenge has its say: halfway and
 *  last, which on a full-length stage is `waves.bossWaves` as it always was. A short stage keeps
 *  that shape, so its last wave is a boss and the stage ends on the chapter's own enemy. */
export function bossWavesFor(stage: number): readonly number[] {
  const count = waveCount(stage);
  return count === BALANCE.waves.count ? BALANCE.waves.bossWaves : [Math.ceil(count / 2), count];
}

/** Whether a boss comes in `wave`; the daily challenge can bring more of them, and endless mode
 *  sends one every `endless.bossEvery` waves for as long as it lasts. */
export function isBossWave(wave: number, bossWaves: readonly number[] = BALANCE.waves.bossWaves, endless = false): boolean {
  return endless ? wave % BALANCE.endless.bossEvery === 0 : bossWaves.includes(wave);
}

/** The bosses endless mode takes turns with, in chapter order: the endless stage's own boss on its
 *  boss waves, then past its last wave one chapter's boss after another, round and round. */
export const ENDLESS_BOSSES: readonly BossKind[] = BOSS_KINDS;

/** The boss of an endless boss wave: the first ten waves are the endless stage's own (the tank),
 *  then the clock on wave 15, the tripod on 20, the anvil on 25, the gear king on 30, the tank on 35... */
export function endlessBoss(wave: number): BossKind {
  const E = BALANCE.endless;
  if (wave <= BALANCE.waves.count) return bossForStage(E.stage);
  const turn = Math.floor((wave - BALANCE.waves.count) / E.bossEvery);
  return ENDLESS_BOSSES[(ENDLESS_BOSSES.indexOf(bossForStage(E.stage)) + turn) % ENDLESS_BOSSES.length];
}

/** The bosses an endless run reaching `wave` has met, in the order it met them. */
export function endlessBossesMet(wave: number): BossKind[] {
  const met: BossKind[] = [];
  for (let w = BALANCE.endless.bossEvery; w <= wave && met.length < ENDLESS_BOSSES.length; w += BALANCE.endless.bossEvery) {
    const kind = endlessBoss(w);
    if (!met.includes(kind)) met.push(kind);
  }
  return met;
}

/** The chapter whose field and theme an endless wave is in: the outskirts for the first
 *  `endless.chapterEvery` waves, then the snowfield, the rail yard, the foundry, the clock tower
 *  and round again. 1-based, as in chapters.ts. */
export function endlessChapter(wave: number): number {
  const n = BALANCE.chapters.length;
  return (Math.floor((Math.max(1, wave) - 1) / BALANCE.endless.chapterEvery) % n) + 1;
}

/** What the chapter of an endless wave's band changes in it: its theme's walking mix, extra
 *  flyers, winders and elites (the outskirts change nothing, so the first band plans as the
 *  endless stage did). The stage twists stay with their stages. */
export function endlessTheme(wave: number): WaveMods & { speed?: number } {
  return BALANCE.chapters[endlessChapter(wave) - 1].theme;
}

/** How fast the walkers of an endless wave go, times the usual: its chapter theme's speed. */
export function endlessSpeed(wave: number): number {
  return endlessTheme(wave).speed ?? 1;
}

/** Endless waves past the last wave of a stage, 0 up to it: how far the mix has tilted. */
function endlessExtra(wave: number, endless: boolean): number {
  return endless ? Math.max(0, wave - BALANCE.waves.count) : 0;
}

/** Base hit points of a grunt in this 1-based wave (multiplied out, not a power: the same bits
 *  on every engine). */
export function waveHp(wave: number): number {
  const w = BALANCE.waves;
  let hp = w.baseHp;
  for (let i = 1; i < wave; i++) hp *= w.hpGrowth;
  return hp;
}

/** A grunt's base hit points in `wave` and how many the wave's crowd counts. In endless mode past the
 *  stage's last wave the hit points grow `endless.hpGrowth` a wave instead, and the crowd stops at
 *  `endless.maxCount`, what it would have had over the cap going into hit points. Whatever else
 *  the wave brings on (the clock's mice) is as tough as its crowd. */
export function crowdOf(wave: number, endless = false): { hp: number; count: number } {
  const w = BALANCE.waves;
  const E = BALANCE.endless;
  const extra = endlessExtra(wave, endless);
  let hp = waveHp(wave - extra);
  for (let i = 0; i < extra; i++) hp *= E.hpGrowth;
  let count = w.baseCount + w.countStep * (wave - 1);
  if (extra > 0 && count > E.maxCount) {
    hp = (hp * count) / E.maxCount;
    count = E.maxCount;
  }
  return { hp, count };
}

/** `mods` with an endless wave's chapter theme laid over: its mix wins, flyers, winders and elites add up. */
function withTheme(mods: WaveMods, wave: number): WaveMods {
  const t = endlessTheme(wave);
  const out: WaveMods = { ...mods };
  if (t.mix) out.mix = t.mix;
  if (t.flyers) out.flyers = (out.flyers ?? 0) + t.flyers;
  if (t.winders) out.winders = (out.winders ?? 0) + t.winders;
  if (t.elite) out.elite = (out.elite ?? 0) + t.elite;
  return out;
}

/** The spawns of one wave of `stage`, sorted by time. Boss waves add the chapter's boss at the start and
 *  half the crowd. Each spawn of the crowd takes one roll, flyers off its bottom end, so a stage
 *  without flyers plans exactly as before they came; winders come at fixed times on top.
 *  `mods` are a stage's chapter theme and twists (or a challenge's bosses); none plans as before.
 *  `endless`: past the stage's last wave the waves keep coming, `endless.hpGrowth` tougher each,
 *  the crowd capped at `endless.maxCount` (what it would have had over the cap goes into hit
 *  points), more brutes, flyers and winders in the mix, and a boss every `endless.bossEvery`; every
 *  `endless.chapterEvery` waves the mix takes the next chapter's theme (`endlessTheme`).
 *  The first wave is the horde (`isHordeWave`): its bigger crowd comes in rushes (`rankAndFile`). */
export function planWave(wave: number, rng: Prng, stage = 1, mods: WaveMods = {}, endless = false): Spawn[] {
  if (endless) mods = withTheme(mods, wave);
  const w = BALANCE.waves;
  const E = BALANCE.endless;
  const bossWaves = mods.bossWaves ?? bossWavesFor(stage);
  const extra = endlessExtra(wave, endless);
  const { hp, count: crowdCount } = crowdOf(wave, endless);
  const hpOf = (kind: EnemyKind) => Math.round(hp * BALANCE.enemies[kind].hp * FP);
  const boss = isBossWave(wave, bossWaves, endless);
  // the first waves send a bigger crowd of weaker enemies: the same hit points and gold in all,
  // but more of them on the road (permille)
  const early = Math.round((w.earlyCrowd[wave - 1] ?? 1) * 1000);
  // and after the horde the first chapter's stages (up to `earlyHpTo`; endless mode's first ten
  // waves, which are its stage's own, too) send `firstCrowd` times that again, each of them that share of one at the wall, for the commander
  // and the on-kill skills too, so the road is busy while the wave weighs what it did
  const first = stage <= w.earlyHpTo && wave <= waveCount(stage) && !isHordeWave(wave) ? Math.round(w.firstCrowd * 1000) : 1000;
  const crowd = Math.round((early * first) / 1000);
  const firstHeft = Math.round(1_000_000 / first);
  // many weak ones bite harder than few strong ones (less overkill), so past the waves `earlyHp`
  // tunes for the idle player the busier crowd keeps `firstHp` of their hit points
  const firstHp = wave > w.earlyHp.length ? Math.round(w.firstHp * 1000) : 1000;
  // the first wave is the horde: some fifty of them in three rushes, smaller, and each a share
  // of one at the wall, for the commander and for the on-kill skills as it is in gold, so the
  // wave weighs what a plain one of `baseCount` would. Its hit points are `horde.hp` of that:
  // fifty-odd bodies coming in twelve seconds want a shot each, and at full weight the potions
  // of a weak save need two for each by stage 4, fall behind and lose by wave 3
  const horde = isHordeWave(wave);
  const heft = Math.round(1_000_000 / crowd);
  // and on the first chapter's stages (up to `earlyHpTo`) tougher in all than the growth alone
  // would make them, so three potions left alone fall behind before the first boss; `earlyHpGold`
  // of the extra comes back as kill gold, so a player who keeps up is not set back. Later stages
  // already press an idle player by then and plan as before. Permille; the boss and the winders
  // keep their own.
  const tough = stage <= w.earlyHpTo ? Math.round((w.earlyHp[wave - 1] ?? 1) * 1000) : 1000;
  const toughGold = 1000 + Math.round(w.earlyHpGold * (tough - 1000));
  const count = Math.round((crowdCount * (boss ? 0.5 : 1) * crowd) / 1000);
  // the rolls are in permille
  const flyers = flyerShare(stage) + (mods.flyers ?? 0);
  const fly = wave >= BALANCE.flyer.wave ? Math.round(Math.min(Math.max(flyers, E.flyerMax), flyers + E.flyerStep * extra) * 1000) : 0;
  const mix = mods.mix ?? w.mix;
  const baseBrute = Math.round(mix.brute * 1000);
  const brute = Math.min(Math.max(baseBrute, E.bruteMax), baseBrute + E.bruteStep * extra);
  const runner = brute + Math.round(mix.runner * 1000);
  const elite = Math.round((mods.elite ?? 0) * 1000);
  const EL = BALANCE.elite;
  const span = ticks(w.spawnWindow);
  const spawns: Spawn[] = [];
  for (let i = 0; i < count; i++) {
    let roll = rng.int(1000);
    let kind: EnemyKind;
    if (roll < fly) kind = 'flyer';
    else {
      roll = Math.trunc(((roll - fly) * 1000) / (1000 - fly));
      kind = wave >= FIRST_WAVE.brute && roll < brute ? 'brute' : wave >= FIRST_WAVE.runner && roll < runner ? 'runner' : 'grunt';
    }
    const spawn: Spawn = { at: Math.trunc((span * i) / count), kind, hp: hpOf(kind) };
    if (crowd !== 1000) {
      spawn.hp = Math.round((spawn.hp * 1000) / crowd);
      spawn.gold = heft;
    }
    if (horde) joinHorde(spawn, heft);
    if (first !== 1000) {
      spawn.heft = firstHeft;
      spawn.hp = Math.round((spawn.hp * firstHp) / 1000);
    }
    if (tough !== 1000) {
      spawn.hp = Math.round((spawn.hp * tough) / 1000);
      spawn.gold = Math.round(((spawn.gold ?? 1000) * toughGold) / 1000);
    }
    // only an elite stage takes this second roll, so the rest plan exactly as before elites
    if (elite > 0 && rng.int(1000) < elite) {
      spawn.elite = true;
      spawn.hp = Math.round(spawn.hp * EL.hp);
      spawn.gold = Math.round((spawn.gold ?? 1000) * EL.gold);
    }
    spawns.push(spawn);
  }
  if (horde) rankAndFile(spawns);
  flock(spawns, wave, stage, endless);
  firstElites(spawns, wave, stage, endless);
  if (boss) {
    const kind = endless ? endlessBoss(wave) : bossForStage(stage);
    // a short stage's last boss weighs a later wave's (bossHpWave); the crowd around it does not
    const bossHp = endless ? hp : crowdOf(bossHpWave(stage, wave)).hp;
    spawns.unshift({ at: 0, kind, hp: Math.round(bossHp * BALANCE.enemies[kind].hp * FP) });
  }
  const wd = BALANCE.winder;
  if ((stage >= wd.stage && wave >= wd.wave) || debutsIn('winder', wave, stage, endless)) {
    const own = stage >= wd.twoFrom ? 2 : 1;
    const base = Math.min(wd.at.length, own + (mods.winders ?? 0));
    // endless: the stage's own winders grow to endless.winderMax, a chapter theme's come on top
    const n = extra > 0 ? Math.max(base, Math.min(E.winderMax, own + Math.floor(extra / E.winderEvery)) + (mods.winders ?? 0)) : base;
    for (let i = 0; i < n; i++) {
      // more winders than the fixed times: spread evenly over the window instead
      const at = n > wd.at.length ? Math.trunc((span * (i + 1)) / (n + 1)) : boss ? ticks(wd.bossAt[i]) : ticks(w.spawnWindow * wd.at[i]);
      spawns.push({ at, kind: 'winder', hp: hpOf('winder') });
    }
    spawns.sort((a, b) => a.at - b.at);
  }
  ARMY.on?.plan(spawns, wave, stage, endless, hpOf, span);
  return spawns;
}

/** The kinds that can come in `wave` of `stage`, in the order the codex lists them: what the
 *  wide battle screen forecasts, without rolling the wave itself. */
export function waveKinds(wave: number, stage: number, mods: WaveMods = {}, endless = false): EnemyKind[] {
  if (endless) mods = withTheme(mods, wave);
  const bossWaves = mods.bossWaves ?? bossWavesFor(stage);
  const kinds: EnemyKind[] = ['grunt'];
  if (wave >= FIRST_WAVE.runner) kinds.push('runner');
  if (wave >= FIRST_WAVE.brute) kinds.push('brute');
  if ((wave >= BALANCE.flyer.wave && flyerShare(stage) + (mods.flyers ?? 0) > 0) || debutsIn('flyer', wave, stage, endless)) kinds.push('flyer');
  if ((stage >= BALANCE.winder.stage && wave >= BALANCE.winder.wave) || debutsIn('winder', wave, stage, endless)) kinds.push('winder');
  if (isBossWave(wave, bossWaves, endless)) kinds.push(endless ? endlessBoss(wave) : bossForStage(stage));
  ARMY.on?.kinds(kinds, wave, stage, endless);
  return kinds;
}
