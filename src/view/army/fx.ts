// The army's battle events drawn (ref/design/s16-enemies-goals.md, 四): the clods a mole throws as
// it goes under or comes up, the mortar's shell on its arc with the ring where it will land, its
// blast on the wall, a tortoise's shield breaking, an egg cracking, the beacon's copper ripple and
// what is left on the field falling apart when a goal is met.

import type { Graphics } from 'pixi.js';
import { TICK_RATE } from '../../sim/math/fixed';
import type { BattleEvent } from '../../sim/types';
import type { FxLayer } from '../battleView/fxLayer';
import { aside } from '../landView';

const EARTH = 0x7a5a3a;
const IRON = 0x2a2a30;
const COPPER = 0xd08a3a;
const BRASS = 0xc9a24a;
/** How high the shell flies over the middle of its arc, world units. */
const SHELL_LIFT = 260;

/** Clods thrown up round (x, y), `p` of the way through. */
export function clods(g: Graphics, x: number, y: number, p: number, color = EARTH, n = 7): void {
  const a = 1 - p;
  for (let i = 0; i < n; i++) {
    const turn = (i / n) * Math.PI * 2 + i;
    const d = 24 + 70 * p;
    const at = aside(x + Math.cos(turn) * d, y + Math.sin(turn) * d * 0.5, 0, -90 * p * (1 - p) * 4 * (0.6 + (i % 3) * 0.2));
    g.circle(at.x, at.y, 7 + (i % 3) * 3).fill({ color, alpha: a });
  }
}

/** The shell on its way from (x, y) to (tx, ty), `p` of the way, and the ring where it lands. */
export function shellArc(g: Graphics, x: number, y: number, tx: number, ty: number, p: number): void {
  g.circle(tx, ty, 50 - 22 * p).stroke({ width: 5, color: 0xff5a3a, alpha: 0.35 + 0.5 * p });
  const at = aside(x + (tx - x) * p, y + (ty - y) * p, 0, -SHELL_LIFT * 4 * p * (1 - p));
  g.circle(at.x, at.y, 14).fill(IRON).stroke({ width: 3, color: 0x0a1320 });
  g.circle(at.x - 4, at.y - 4, 4).fill({ color: 0xffffff, alpha: 0.5 });
}

/** The ripple of the beacon's pulse out to `radius`. */
export function ripple(g: Graphics, x: number, y: number, radius: number, p: number): void {
  g.ellipse(x, y, radius * p, radius * p * 0.85).stroke({ width: 14 * (1 - p) + 2, color: COPPER, alpha: 0.8 * (1 - p) });
  g.ellipse(x, y, radius * p * 0.7, radius * p * 0.6).stroke({ width: 4, color: BRASS, alpha: 0.5 * (1 - p) });
}

/** Shards of a broken shell or shield flying off (x, y). */
export function shards(g: Graphics, x: number, y: number, p: number, color: number, n = 6, size = 14): void {
  for (let i = 0; i < n; i++) {
    const turn = (i / n) * Math.PI * 2 + 0.4;
    const d = 20 + 80 * p;
    const at = aside(x + Math.cos(turn) * d, y + Math.sin(turn) * d * 0.6, 0, 60 * p * p - 50 * p);
    const s = size * (1 - 0.5 * p);
    g.poly([at.x, at.y - s, at.x + s * 0.8, at.y + s * 0.4, at.x - s * 0.6, at.y + s * 0.5]).fill({ color, alpha: 1 - p });
  }
}

/** One of the army's events onto `fx`; the rest are not its own. */
export function armyEvent(fx: FxLayer, ev: BattleEvent): void {
  switch (ev.type) {
    case 'dig':
      fx.effect(0.5, (g, life) => clods(g, ev.x, ev.y, 1 - life), true);
      break;
    case 'shell':
      fx.effect(ev.flight / TICK_RATE, (g, life) => shellArc(g, ev.x, ev.y, ev.tx, ev.ty, 1 - life));
      break;
    case 'blast':
      fx.burst(ev.x, ev.y, 90, 0xff7a2a, 0.45);
      fx.effect(0.6, (g, life) => clods(g, ev.x, ev.y, 1 - life, 0x6a6a70, 9));
      break;
    case 'plate':
      fx.effect(0.7, (g, life) => shards(g, ev.x, ev.y, 1 - life, 0xe8dcb8, 7, 18));
      break;
    case 'split':
      fx.burst(ev.x, ev.y, 60, BRASS, 0.3);
      fx.effect(0.6, (g, life) => shards(g, ev.x, ev.y, 1 - life, BRASS, 8, 12));
      break;
    case 'pulse':
      fx.effect(0.9, (g, life) => ripple(g, ev.x, ev.y, ev.radius, 1 - life), true);
      break;
    case 'crumble':
      for (const at of ev.at) fx.effect(0.7, (g, life) => shards(g, at.x, at.y, 1 - life, 0x8a8070, 5, 10));
      break;
    default:
      // every other event is the battle view's own (battleView/battleEvents.ts)
      break;
  }
}
