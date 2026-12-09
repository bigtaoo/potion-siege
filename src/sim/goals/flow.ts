// The waves of a goal stage (ref/design/s16-enemies-goals.md, 三). Escort and beacon stages send
// theirs as any stage does; a hold stage sends the next every `hold.every` seconds without waiting
// for the field to clear, though a boss still holds it back. Once the stage's own waves are out, a
// hold stage sends its last plain wave again, `hold.grow` tougher each time, and a beacon stage,
// its beacon still up, its last wave every `beacon.replayEvery` seconds, `beacon.grow` tougher
// each time.

import type { GoalState } from '../armyHooks';
import A from '../army/army.json';
import type { Battle } from '../battle';
import { pm, ticks } from '../math/fixed';
import { spawn, startWave } from '../spawn';
import { BALANCE, isBoss } from '../types';
import { bossWavesFor, isBossWave, planWave, waveCount } from '../waves';

const W = BALANCE.waves;

/** Brings in what is due; with few on the field the next spawn comes now. `count` is how many
 *  stand on the field (the beacon not among them). */
function bringIn(b: Battle, count: number): boolean {
  b.waveTime++;
  const thin = count <= W.callAt;
  if (thin && b.pending.length > 0 && b.pending[0].at > b.waveTime) b.waveTime = b.pending[0].at;
  while (b.pending.length > 0 && b.pending[0].at <= b.waveTime) spawn(b, b.pending.shift()!);
  return thin;
}

/** Wave `wave` of the stage once more, `grow` permille tougher for each time it came again. */
function again(b: Battle, g: GoalState, wave: number, grow: number): void {
  g.rep = (g.rep ?? 0) + 1;
  const hp = b.setup.enemyHp * (1000 + grow * g.rep);
  const rest = b.pending.map((s) => ({ ...s, at: Math.max(0, s.at - b.waveTime) }));
  const next = planWave(wave, b.enemyRng, b.setup.stage, b.setup.modifiers).map((s) => ({ ...s, hp: Math.round((s.hp * hp) / 1000) }));
  b.pending = [...rest, ...next].sort((x, y) => x.at - y.at);
  b.waveTime = 0;
}

/** The waves of an escort or beacon stage: as any stage's, then for a beacon its replays. */
export function plainWaves(b: Battle, g: GoalState, beacon: boolean): void {
  const count = b.enemies.length - (beacon ? 1 : 0);
  const thin = bringIn(b, count);
  const last = waveCount(b.setup.stage);
  const bossAlive = b.enemies.some((e) => isBoss(e.kind));
  if (b.wave < last) {
    if (b.pending.length === 0 && (thin || b.waveTime >= ticks(W.spawnWindow + W.gap)) && !bossAlive) startWave(b, b.wave + 1);
    return;
  }
  if (!beacon || b.pending.length > 0) return;
  if (++g.left >= ticks(A.beacon.replayEvery)) {
    g.left = 0;
    again(b, g, last, pm(A.beacon.grow));
  }
}

/** The waves of a hold stage: the next every `hold.every` seconds, or once the field is thin. */
export function holdWaves(b: Battle, g: GoalState): void {
  g.left = Math.max(0, g.left - 1);
  const thin = bringIn(b, b.enemies.length);
  // a boss on the field holds the next wave back, as on any stage
  if (b.enemies.some((e) => isBoss(e.kind))) return;
  if (!(b.waveTime >= ticks(A.hold.every) || (thin && b.pending.length === 0))) return;
  const stage = b.setup.stage;
  const last = waveCount(stage);
  if (b.wave < last) {
    const rest = b.pending.map((s) => ({ ...s, at: Math.max(0, s.at - b.waveTime) }));
    startWave(b, b.wave + 1);
    b.pending = [...rest, ...b.pending].sort((x, y) => x.at - y.at);
    return;
  }
  const bossWaves = b.setup.modifiers?.bossWaves ?? bossWavesFor(stage);
  let plain = last;
  while (plain > 1 && isBossWave(plain, bossWaves, false)) plain--;
  again(b, g, plain, pm(A.hold.grow));
}
