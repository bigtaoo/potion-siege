// Where the new army comes in a wave (ref/design/s16-enemies-goals.md, 2.4). No dice: a kind's
// share of the crowd adds up spawn by spawn, and each time it passes a whole one the next grunt of
// the crowd turns into it, as the debut flock does (debuts.ts), its hit points those of the new
// kind to the grunt's and its gold brought down so it pays what the grunt did. The mortars come on
// top at fixed times, as the winders do. Each kind debuts on wave 2 of its chapter's second stage:
// every `every`-th of the crowd (one mortar). Endless runs take their band's chapter at its top.

import { ARMY_FROM } from '../armyHooks';
import { BALANCE, isBoss, type EnemyKind } from '../types';
import { endlessChapter, type Spawn } from '../waves';
import A from './army.json';

const E = BALANCE.enemies;
type Mix = { shares: [EnemyKind, number][]; mortars: number; debut?: EnemyKind };

/** The chapter of `stage` (1-5), or of an endless wave's band. */
export function chapterOf(stage: number, wave: number, endless: boolean): number {
  return endless ? endlessChapter(wave) : Math.min(A.shares.length, Math.ceil(stage / 10));
}

/** What of the army comes in `wave` of `stage`: each kind's share of the crowd (permille), the
 *  mortars, and the kind that debuts in it. */
export function mixOf(wave: number, stage: number, endless: boolean): Mix {
  const ch = chapterOf(stage, wave, endless);
  const mix: Mix = { shares: [], mortars: 0 };
  if (ch < 2) return mix;
  const table = A.shares[ch - 1] as Record<string, [number, number, number]>;
  const top = ch * 10;
  for (const [kind, [lo, hi, from]] of Object.entries(table)) {
    const k = kind as EnemyKind;
    if (!endless && (stage < from || wave < ARMY_FROM[k]!.wave)) continue;
    const at = endless ? top : stage;
    const share = top > from ? lo + ((hi - lo) * (at - from)) / (top - from) : hi;
    mix.shares.push([k, Math.round(share * 1000)]);
  }
  const mortarFrom = ARMY_FROM.mortar!;
  if (endless || (stage >= mortarFrom.stage && wave >= mortarFrom.wave)) {
    mix.mortars = A.mortars[ch - 1] * (ch === 4 && (endless || stage >= A.mortarsTwoFrom) ? 2 : 1);
  }
  if (!endless) {
    for (const k of ['mole', 'shield', 'mortar', 'egg'] as const) {
      if (ARMY_FROM[k]!.debut === stage && wave === 2) mix.debut = k;
    }
    if (mix.debut === 'mortar') mix.mortars = 1;
  }
  return mix;
}

/** Turns grunt `s` into `kind`, as tough as that kind is to a grunt and paying what it did. */
function become(s: Spawn, kind: EnemyKind): void {
  s.hp = Math.round((s.hp * Math.round(E[kind].hp * 1000)) / Math.round(E.grunt.hp * 1000));
  s.gold = Math.round(((s.gold ?? 1000) * E.grunt.gold) / E[kind].gold);
  s.kind = kind;
}

/** The crowd of a wave: what the shares and the debut pick from. */
const crowd = (s: Spawn): boolean => !isBoss(s.kind) && s.kind !== 'flyer' && s.kind !== 'winder';

export function plan(spawns: Spawn[], wave: number, stage: number, endless: boolean, hpOf: (kind: EnemyKind) => number, span: number): void {
  const mix = mixOf(wave, stage, endless);
  if (mix.debut && mix.debut !== 'mortar') {
    let n = 0;
    for (const s of spawns) if (crowd(s) && ++n % A.every === 0) become(s, mix.debut);
  } else if (mix.shares.length > 0) {
    const acc = mix.shares.map(() => 500);
    const owed = mix.shares.map(() => 0);
    for (const s of spawns) {
      if (!crowd(s)) continue;
      mix.shares.forEach(([, share], i) => {
        acc[i] += share;
        while (acc[i] >= 1000) {
          acc[i] -= 1000;
          owed[i]++;
        }
      });
      const i = owed.findIndex((o) => o > 0);
      if (s.kind === 'grunt' && i >= 0) {
        owed[i]--;
        become(s, mix.shares[i][0]);
      }
    }
  }
  if (mix.mortars > 0) {
    const at = mix.mortars === 1 ? [A.mortar.at[0]] : A.mortar.at.slice(1, 1 + mix.mortars);
    for (const t of at) spawns.push({ at: Math.trunc(span * t), kind: 'mortar', hp: hpOf('mortar') });
    spawns.sort((a, b) => a.at - b.at);
  }
}

/** Adds the army's kinds that can come in `wave` to the forecast. */
export function kinds(list: EnemyKind[], wave: number, stage: number, endless: boolean): void {
  const mix = mixOf(wave, stage, endless);
  const add = (k: EnemyKind): void => {
    if (!list.includes(k)) list.push(k);
  };
  if (mix.debut) add(mix.debut);
  for (const [k, share] of mix.shares) if (share > 0) add(k);
  if (mix.mortars > 0) add('mortar');
  if (list.includes('egg')) add('mite');
}
