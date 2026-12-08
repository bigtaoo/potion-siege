// The heroes on the wall as the battle draws them, cell by cell: whose turn it is to throw and
// where at, the one just summoned flying in from the commander's flask, the one just moved landing
// in its new cell, the ones dazed by the anvil, and the one held under the finger.

import { Graphics } from 'pixi.js';
import { SLOT_COUNT, slotCenter, type Battle } from '../../sim/battle';
import { TICK_RATE } from '../../sim/math/fixed';
import { BALANCE, HERO_KINDS, type Hero, type HeroKind } from '../../sim/types';
import { access } from '../access';
import { kindMark } from '../kindMarks';
import type { SpriteLayer } from '../art';
import { stunStars } from '../effects';
import { aside, drawUpright, isLand } from '../landView';
import { INK, type PotionLayer } from '../potion';
import { COLORS } from '../ui';
import { commanderMid } from './commander';
import { CellPose } from './cellPose';
import { STILL, drawCell, type FigureAnim } from './figures';
import type { MergeAnims } from './merges';
import { DrawnFrom } from './redraw';

const G = BALANCE.grid;
/** Seconds before a throw that the arm starts drawing back. */
const WIND_UP = 0.25;
/** Seconds a summoned hero flies from the flask to its cell, and a moved one takes to land. */
export const FLIGHT = 0.3;
export const LANDING = 0.25;
/** How far (view units) a throw at a target that far off to the side leans all the way. */
const AIM_SPAN = 400;
/** How much bigger the potions of a level 1-3 cell stand on an upright field, where the cells
 *  are small on the screen; a field on its side keeps them as they are. */
export const UPRIGHT_SCALE = 1.18;

/** The size the figures of a level `star` hero stand at in their cell. */
export function cellScale(star: number): number {
  return isLand() || star >= BALANCE.maxStar ? 1 : UPRIGHT_SCALE;
}

/** The corner badge of a cell centred on (x, y), its hero at level `star`: that many gold stars
 *  on a dark tab, upright on the screen at the cell's top left corner. */
export function starBadge(g: Graphics, x: number, y: number, star: number): void {
  const at = aside(x, y, -G.cellW / 2 + 6, -G.cellH / 2 + 4);
  const w = 12 + star * 18;
  drawUpright(g, at.x, at.y, (ox, oy) => {
    g.roundRect(ox, oy, w, 26, 13).fill({ color: INK, alpha: 0.78 }).stroke({ width: 2, color: COLORS.gold });
    for (let i = 0; i < star; i++) g.star(ox + 15 + i * 18, oy + 13, 5, 8, 3.6, 0).fill(COLORS.gold);
  });
}

/** The colourblind mark of a cell centred on (x, y), its hero of `kind`: the kind's shape on a
 *  dark disc at the cell's top right corner, across from the level badge (kindMarks.ts). */
export function kindBadge(g: Graphics, x: number, y: number, kind: HeroKind): void {
  const at = aside(x, y, G.cellW / 2 - 22, -G.cellH / 2 + 20);
  drawUpright(g, at.x, at.y, (ox, oy) => kindMark(g, kind, ox, oy, 17));
}

/** What the view remembers about the hero in a cell, to animate its throws and arrival. */
export interface CellAnim {
  id: number;
  shots: number;
  /** Battle time (seconds) of its last throw. */
  lastShot: number;
  /** View time it appeared, and it landed after a move. */
  born: number;
  /** It appeared out of a merge. */
  fused: boolean;
  landed: number;
  /** -1 to 1: how far to the left or right on the screen it last threw. */
  aim: number;
}

/** The lean of something that moved `dx` right of where it was on the screen. */
export function aimAt(dx: number): number {
  return Math.max(-1, Math.min(1, dx / AIM_SPAN));
}

/** How a hero moved into its cell `since` seconds ago lands: squashed flat, then springing back. */
export function landing(since: number): number {
  if (since < 0 || since >= LANDING) return 0;
  const k = since / LANDING;
  return 0.3 * (1 - k) ** 2 * Math.cos(k * Math.PI * 2.5);
}

/** Where a hero summoned `k` (0-1) of the way through its flight is, from (x0, y0) to (x1, y1) in
 *  an arc above the straight line. */
export function arc(x0: number, y0: number, x1: number, y1: number, k: number): { x: number; y: number } {
  const lift = Math.sin(Math.PI * k) * 160;
  // the point aside fills in again on its next call: read it before then
  return aside(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0, -lift);
}

/** What marks cell `s` (centred on `c`, its hero at level `star`) besides its heroes: a gold
 *  glow when the held hero can merge into it, a gold ring round a top-level hero, its level on a
 *  badge in the corner (over the heroes, on `badges` when they are drawn again this frame). */
function cellMarks(g: Graphics, badges: Graphics | null, c: { x: number; y: number }, match: boolean, h: Hero | null, t: number): void {
  const star = h ? h.star : 0;
  const x = c.x - G.cellW / 2 + 8;
  const y = c.y - G.cellH / 2 + 8;
  const w = G.cellW - 16;
  const ht = G.cellH - 16;
  if (match) g.roundRect(x - 10, y - 10, w + 20, ht + 20, 32).fill({ color: COLORS.gold, alpha: 0.3 + 0.2 * Math.sin(t * 10) });
  // the cell's slab is part of the wall (drawWall)
  if (star >= BALANCE.maxStar) g.roundRect(x, y, w, ht, 12).stroke({ width: 6, color: COLORS.gold });
  if (match) g.roundRect(x, y, w, ht, 20).stroke({ width: 6, color: COLORS.gold });
  if (star && badges) starBadge(badges, c.x, c.y, star);
  if (h && badges && access.colorblind) kindBadge(badges, c.x, c.y, h.kind);
}

/** Cells packed into one number of a badge key: 7 bits each (the level and, with the colourblind
 *  marks, the kind), 7 of them and the turn's and the marks' bits stay within the 53 bits a
 *  number holds exactly. */
const KEY_CELLS = 7;
export const KEY_BASE = 128;
/** A cell's level steps over every kind's mark (and none), so no level and kind read as another. */
export const KIND_SPAN = HERO_KINDS.length + 1;
const keys = [0, 0, 0, 0, 0, 0, 0, 0];

/** The level of each open cell's hero and, with the marks on, its kind, and the field's turn and
 *  the marks' switch, in up to eight numbers of KEY_CELLS cells: the badges' look. */
export function badgeKeys(b: Battle): readonly number[] {
  keys.fill(0);
  const marks = access.colorblind;
  keys[0] = (isLand() ? 1 : 0) + (marks ? 2 : 0);
  for (let s = 0; s < SLOT_COUNT; s++) {
    const i = Math.floor(s / KEY_CELLS);
    const h = b.isOpen(s) ? b.slots[s] : null;
    const cell = h ? h.star * KIND_SPAN + (marks ? HERO_KINDS.indexOf(h.kind) + 1 : 0) : 0;
    keys[i] = keys[i]! * KEY_BASE + cell;
  }
  return keys;
}

export class HeroCells {
  /** The cells' level badges, over the potions and under the rest of what is over them; drawn
   *  again only when a level changes. */
  readonly badges = new Graphics();
  private readonly badgesFrom = new DrawnFrom();
  private anims: (CellAnim | null)[] = [];
  /** View time each slot's summon left the flask. */
  private flights = new Map<number, number>();
  /** View time each hero (by id) was moved to another cell. */
  private moves = new Map<number, number>();
  /** The held hero's lean and stretch, eased toward how fast the finger moves. */
  private lean = 0;
  private stretch = 0;
  private readonly last = { x: 0, y: 0 };
  /** The held hero's anim, and a flying one's: each filled in again for every frame. */
  private readonly heldAnim: FigureAnim = { ...STILL, spin: 0, squash: 0 };
  private readonly flightAnim: FigureAnim = { ...STILL, spin: 0 };
  private readonly flightOf = (): FigureAnim => this.flightAnim;
  private readonly pose = new CellPose();
  /** How many foes are at the wall, 0-1, eased so the heroes' fretting comes and goes gently, and
   *  the view time it was last eased at. */
  private fear = 0;
  private feared = -1;

  constructor(private readonly merges: MergeAnims) {}

  clear(): void {
    this.anims = [];
    this.fear = 0;
    this.feared = -1;
    this.flights.clear();
    this.moves.clear();
  }

  /** The hero in `slot` threw at (tx, ty) (view units) at battle time `bt`: its anim, to place
   *  the throw. */
  shot(slot: number, bt: number, tx: number, ty: number): CellAnim | null {
    const a = this.anims[slot];
    if (!a) return null;
    a.shots++;
    a.lastShot = bt;
    const c = slotCenter(slot);
    a.aim = aimAt(isLand() ? c.y - ty : tx - c.x);
    return a;
  }

  /** A hero was summoned into `slot` at view time `now`. */
  summoned(slot: number, now: number): void {
    this.flights.set(slot, now);
  }

  /** The hero `id` was moved to another cell at view time `now`. */
  moved(id: number, now: number): void {
    this.moves.set(id, now);
  }

  /** The held hero, its finger at `at`, `dt` seconds after the last frame: it leans and
   *  stretches the way it is dragged. */
  held(at: { x: number; y: number }, dt: number): FigureAnim {
    const vx = dt > 0 ? (isLand() ? this.last.y - at.y : at.x - this.last.x) / dt : 0;
    const vy = dt > 0 ? (isLand() ? at.x - this.last.x : at.y - this.last.y) / dt : 0;
    this.last.x = at.x;
    this.last.y = at.y;
    const ease = Math.min(1, dt * 14);
    this.lean += (Math.max(-0.4, Math.min(0.4, vx / 2500)) - this.lean) * ease;
    this.stretch += (Math.min(0.15, Math.hypot(vx, vy) / 12000) - this.stretch) * ease;
    const a = this.heldAnim;
    a.spin = this.lean;
    a.squash = -this.stretch;
    return a;
  }

  /** Lets go of the held hero: it starts from rest next time. */
  drop(at: { x: number; y: number }): void {
    this.last.x = at.x;
    this.last.y = at.y;
    this.lean = this.stretch = 0;
  }

  /** Draws the heroes of `b` at view time `now` and battle time `bt`: cells on `g`, over them
   *  on `ho`, figures into `art` and `potions`. `from` is the cell being dragged, `hint` the cells
   *  to hop, `foes` whether there is anything to throw at. */
  draw(b: Battle, g: Graphics, ho: Graphics, art: SpriteLayer, potions: PotionLayer, now: number, bt: number, from: number | null, hint: number[] | null, foes: boolean): void {
    const fear = this.fret(b, now);
    const won = b.result === 'won';
    const k = badgeKeys(b);
    const badges = this.badgesFrom.changed(k[0]!, k[1], k[2], k[3], k[4], k[5], k[6], k[7]) ? this.badges.clear() : null;
    for (let s = 0; s < SLOT_COUNT; s++) {
      const h = b.slots[s];
      // cells not built yet are just ground
      if (!b.isOpen(s)) continue;
      const c = slotCenter(s);
      const match = from !== null && b.canMerge(from, s);
      cellMarks(g, badges, c, match, h, now);
      if (!h) {
        this.anims[s] = null;
        continue;
      }
      let a = this.anims[s];
      if (!a || a.id !== h.id) a = this.anims[s] = this.arrive(h.id, s, now);
      // its potion draws back just before it throws
      const cell = a;
      const n = 1;
      // the cooldown is in thousandths of a tick
      const left = h.cooldown / (TICK_RATE * 1000);
      const stunned = (h.stunTime ?? 0) > 0;
      // with nothing to shoot at the cooldown keeps resetting to a few hundredths: no wind-up then;
      // a dazed one lets its arm down and sways
      const wind = foes && !stunned && left > 0 && left < WIND_UP ? 1 - left / WIND_UP : 0;
      const daze = stunned ? Math.sin(bt * 9 + s) * 0.12 : undefined;
      const squash = landing(now - cell.landed) || undefined;
      const anim = this.pose.set(cell, n, wind, bt, now, daze, squash, fear, won);
      const hop = hint?.includes(s) ? Math.abs(Math.sin(now * 7)) * 16 : 0;
      const mid = aside(c.x, c.y, 0, -10 - hop);
      // while dragging, the heroes it can merge with glow and everything else steps back
      const dim = from !== null && s !== from && !match;
      drawCell(now, g, ho, art, potions, h.kind, h.star, mid.x, mid.y, cellScale(h.star), s === from ? 0.35 : 1, s, dim, anim);
      if (stunned) stunStars(ho, c.x, c.y - G.cellH / 2 - 6, now);
    }
    this.flying(b, g, ho, art, potions, now);
  }

  /** How much the heroes fret at view time `now`: four foes at the wall are as bad as it gets. */
  private fret(b: Battle, now: number): number {
    let at = 0;
    for (const e of b.enemies) if (e.atWall && e.hp > 0) at++;
    const dt = this.feared < 0 ? 0 : Math.min(0.1, Math.max(0, now - this.feared));
    this.feared = now;
    this.fear += (Math.min(1, at / 4) - this.fear) * Math.min(1, dt * 3);
    return this.fear;
  }

  /** The anim of hero `id` new in `slot` at view time `now`: it pops in once its merge has
   *  fused or its summon has flown in, or lands if it was only moved. */
  private arrive(id: number, slot: number, now: number): CellAnim {
    const a: CellAnim = { id, shots: 0, lastShot: -99, born: this.merges.bornAt(slot, now), fused: this.merges.fusing(slot), landed: -99, aim: 0 };
    const moved = this.moves.get(id);
    this.moves.delete(id);
    const flew = this.flights.get(slot);
    if (moved !== undefined && now - moved < 1) {
      a.born = -99;
      a.fused = false;
      a.landed = now;
    } else if (flew !== undefined) a.born = Math.max(a.born, flew + FLIGHT);
    return a;
  }

  /** The summoned heroes on their way from the commander's flask to their cells. */
  private flying(b: Battle, g: Graphics, ho: Graphics, art: SpriteLayer, potions: PotionLayer, now: number): void {
    for (const [slot, at] of this.flights) {
      const k = (now - at) / FLIGHT;
      const h = b.slots[slot];
      if (k >= 1 || !h) {
        this.flights.delete(slot);
        continue;
      }
      if (k < 0) continue;
      const from = commanderMid();
      const to = slotCenter(slot);
      const p = arc(from.x, from.y, to.x, to.y - 10, k);
      // a spark trails it
      g.circle(p.x, p.y, 10 * (1 - k) + 4).fill({ color: COLORS.gold, alpha: 0.6 });
      this.flightAnim.spin = (1 - k) * Math.PI * 2;
      drawCell(now, g, ho, art, potions, h.kind, h.star, p.x, p.y, (0.5 + 0.5 * k) * cellScale(h.star), 1, slot, false, this.flightOf);
    }
  }
}
