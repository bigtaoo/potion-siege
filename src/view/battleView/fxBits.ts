// What the commonest effects throw as particles (fxParticles.ts): the spark of a shot landing, a
// wreck's smoke and flying parts, the embers out of a fire hit, the shards out of an ice hit and the
// glass of a cast flask bursting. Each throws what its drawn shapes did (effects.ts, impactKill.ts),
// on the same paths, so the look is kept and only the cost goes; the counts are thinned by the
// quality level (impactTier) as before.

import type { HeroKind } from '../../sim/types';
import { HIT_TIME, hitEffect } from '../effects';
import type { FxLayer } from './fxLayer';
import type { FxParticles } from './fxParticles';
import { dice } from './fxParticles';
import type { KillTier } from './impactKill';
import { particles } from './impactTier';

const EMBER = 0xffb020;
const ICE = 0x3aa8e0;
const GLASS = 0xbff4fa;
const SMOKE = 0xe8e4dc;
/** A frame's size to give for a shape of `d` design pixels, by how much of its square it fills. */
const GEAR = 2.4;
const SHARD = 1.5;
const EMBER_K = 1.6;

/** The spark of a hit landing at (x, y), with two glints off it. */
export function sparkBits(bits: FxParticles, x: number, y: number): void {
  const r = dice(x * 0.31 + y * 0.17);
  bits.emit('spark', x, y, { life: 0.14, size: 38, end: 20, turn: r() * 0.6 - 0.3 });
  for (let i = 0; i < particles(2); i++) {
    const a = r() * Math.PI * 2;
    bits.emit('glint', x, y, { vx: Math.cos(a) * 260, vy: Math.sin(a) * 260 - 60, drag: 0.02, life: 0.24, size: 22, end: 8 });
  }
}

/** A wreck coming apart at (x, y) as loud as `tier`: three puffs of smoke and `n` of its parts
 *  flung up and falling, over `time` seconds. */
export function killBits(bits: FxParticles, x: number, y: number, tier: KillTier, n: number, time: number): void {
  const k = tier === 'boss' ? 2.2 : 1;
  for (const [dx, dy, r] of [[-18, 4, 26], [18, 2, 24], [0, -16, 30]]) {
    const puff = { vx: dx * k * 3, vy: dy * k * 3 - 20, drag: 0.1, life: time * 0.5, size: r * k * 1.4, end: r * k * 2.6, tint: SMOKE };
    bits.emit('smoke', x + dx * k * 0.6, y + dy * k * 0.6, puff);
  }
  const r = dice(x * 0.13 + y * 0.29);
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55;
    const v = ((160 + (i % 3) * 50) * k) / time;
    const how = { vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, fall: 840 / (time * time), spin: (i % 2 ? 9 : -9) / time, turn: r() * 6, life: time };
    if (i % 3 === 2) bits.emit('spring', x, y, { ...how, size: 53 * k });
    else if (i % 4 === 3) bits.emit('screw', x, y, { ...how, size: 51 * k });
    else bits.emit(i % 4 === 1 ? 'brass' : 'gear', x, y, { ...how, size: (i % 2 ? 17 : 23) * k * GEAR });
  }
}

/** The embers thrown out of a fire hit `radius` wide at (x, y), drifting up as they go. */
export function emberBits(bits: FxParticles, x: number, y: number, radius: number, life: number): void {
  const seed = (x * 7 + y * 13) % 6.283;
  for (let i = 0; i < particles(6); i++) {
    const ang = seed + (i * Math.PI) / 3;
    const v = radius * 5.5;
    bits.emit('ember', x + Math.cos(ang) * radius * 0.35, y + Math.sin(ang) * radius * 0.35, {
      vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 75, drag: 0.04, life, size: 20 * EMBER_K, end: 8 * EMBER_K, tint: EMBER,
    });
  }
}

/** The ice shards flying out of an ice hit at (x, y), each turned the way it flies. */
export function iceBits(bits: FxParticles, x: number, y: number, life: number): void {
  const seed = (x * 7 + y * 13) % 6.283;
  for (let i = 0; i < particles(6); i++) {
    const ang = seed + (i * Math.PI) / 3;
    bits.emit('shard', x + Math.cos(ang) * 14, y + Math.sin(ang) * 14, {
      vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260, drag: 0.03, turn: ang + Math.PI / 2, life, size: 42 * SHARD, end: 26 * SHARD, tint: ICE,
    });
  }
}

/** A cast flask's glass bursting at (x, y): a dozen shards flung out and falling. */
export function glassBits(bits: FxParticles, x: number, y: number): void {
  const life = 0.7;
  for (let i = 0; i < particles(12); i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.3;
    const v = (220 + (i % 3) * 70) * 4;
    const s = 16 + (i % 4) * 5;
    bits.emit('shard', x, y, {
      vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.8, drag: 0.004, fall: 1550, spin: (i % 2 ? 8 : -8) / life, turn: i,
      life, size: s * 1.5 * SHARD, tint: GLASS,
    });
  }
}

/** A shot of `kind` landing at (x, y) over `radius`: its drawn hit, and the embers or shards it
 *  throws as particles where there are any. The fire blast is wide, so it goes on the ground and
 *  the enemies in it stay visible. */
export function hitFx(fx: FxLayer, kind: HeroKind | 'poison', x: number, y: number, radius: number): void {
  const thrown = fx.bits.ready && (kind === 'fire' || kind === 'ice');
  fx.effect(HIT_TIME[kind] ?? 0.35, (g, life) => hitEffect(g, kind, x, y, radius, 1 - life, !thrown), kind === 'fire');
  if (!thrown) return;
  if (kind === 'fire') emberBits(fx.bits, x, y, radius, HIT_TIME.fire);
  else iceBits(fx.bits, x, y, HIT_TIME.ice);
}
