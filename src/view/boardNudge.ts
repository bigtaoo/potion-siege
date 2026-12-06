// The board's own guiding hand, owned by the HUD (Hud.ts): on a full grid with a pair to fuse and
// gold for a summon, pulsing rings round the pair, the dragging arc and the tutorial's hand along
// it; else the hand at the next move (nextMove.ts), tapping a button or dragging along a pair. It
// also keeps who else holds a hand (HandOff), so only one shows at a time, and the player's last
// move the tutorial's steps wait out (tutorialFlow.ts).

import { Container, Graphics, Sprite } from 'pixi.js';
import type { Battle } from '../sim/battle';
import { BALANCE } from '../sim/types';
import { handTexture } from './art';
import { LIGHT, P } from './kit';
import { MoveRest } from './moveRest';
import { NextMove, type Move } from './nextMove';
import { drawArc, pointingHand, quad } from './Tutorial';

type Point = { x: number; y: number };

/** How long the grid stays full with a pair to fuse and gold for a summon before the board
 *  points at the pair by itself. */
export const NUDGE_AFTER = 2;
/** The same for a veteran, who may well be about to fuse: the board points later, at once only when
 *  a summon is tapped on a full grid. */
export const VETERAN_NUDGE_AFTER = 5;
/** Merges after which a player knows how: the board points later (VETERAN_NUDGE_AFTER), with no
 *  plate explaining. */
export const VETERAN_MERGES = 20;

/** One hand at a time: while the board's own hand drags along a pair to fuse (`board`, set as it
 *  draws) or a tutorial step points (`lesson`, set as the lessons show), the commander's waits
 *  (battleView/cmdHints.ts); the glow and the call to tap still ask for the cast. */
export interface HandOff {
  board: boolean;
  lesson: boolean;
}

/** What the nudge needs of the HUD it points over, in the HUD's units. */
export interface NudgeBoard {
  /** Where the hand taps a button now (hudButton.ts tapPoint: beside its price, off its caption). */
  button(which: 'summon' | 'upgrade'): Point;
  /** Where a cell's centre lies: on a field turned on its side, turned with it. */
  cell(slot: number): Point;
  /** The field is turned on its side. */
  turned(): boolean;
}

export class BoardNudge {
  /** Around the two cells that could fuse: pulsing rings and the dragging arc, under the buttons;
   *  the hand over them. None takes taps, so the drag reaches the board under them. */
  readonly rings = new Graphics();
  readonly arc = new Graphics();
  readonly hand = new Container();
  /** The hand at the next move when the grid is not full; its `onHint` reports the idle hand. */
  readonly next = new NextMove();
  readonly handOff: HandOff = { board: false, lesson: false };
  /** The player's last move, which the tutorial's next step waits out. */
  readonly lessonRest = new MoveRest();
  /** The full-grid pointer on the board; off while the tutorial points at things itself. */
  on = true;
  /** Past VETERAN_MERGES: the pointer later. */
  veteran = false;
  /** The settings' hints switch: the hand at the next move when idle, past the early battles. */
  hints = true;
  /** One of the player's first battles: the hand shows each move as soon as it can be made. */
  early = false;
  /** Seconds the grid has been full with a pair and gold for a summon; the pointer shows past NUDGE_AFTER. */
  private fullTime = 0;
  /** The player tapped the grey summon button on a full grid: point at once until a cell frees up. */
  private asked = false;
  private time = 0;

  constructor(private readonly board: NudgeBoard) {
    for (const o of [this.rings, this.arc, this.hand]) o.eventMode = 'none';
    this.hand.addChild(pointingHand());
    this.hand.rotation = Math.PI - 0.35;
  }

  /** A new battle: the clocks start over. */
  reset(b: Battle): void {
    this.next.reset(b);
    this.fullTime = 0;
    this.asked = false;
  }

  /** A tap on the grey summon button: on a full grid the board points at a pair at once. */
  ask(b: Battle): void {
    if (!b.paused && b.freeSlots().length === 0) this.asked = true;
  }

  /** The rings and arc are up round a pair. */
  get pointing(): boolean {
    return this.arc.visible;
  }

  /** Points this frame, `dt` seconds on: `pair` is a pair to fuse on the grid, if `full`. Returns
   *  the next move the hand shows (the idle or early hand), for 召唤 to swell with it. */
  update(b: Battle, full: boolean, pair: [number, number] | null, dt: number): Move | null {
    // the next move: at once in the first battles, else for a player who has stopped
    const shown = this.next.update(b, this.early, this.on && (this.early || this.hints), dt);
    if (!full) this.asked = false;
    this.fullTime = pair && b.gold >= b.summonCost() ? this.fullTime + dt : 0;
    const nudgePair = this.on && pair && (this.asked || this.fullTime >= (this.veteran ? VETERAN_NUDGE_AFTER : NUDGE_AFTER)) ? pair : null;
    this.pointAt(nudgePair ?? shown, dt);
    return shown;
  }

  /** The pointer over the two cells of `pair` (design units), or hidden when it is null: the
   *  tutorial's merge look, its hand dragging along an arc from one to the other. A button has
   *  the hand alone tapping it, as the tutorial does. */
  private pointAt(pair: Move | null, dt: number): void {
    this.rings.visible = this.arc.visible = this.handOff.board = Array.isArray(pair);
    this.hand.visible = pair !== null;
    if (!pair) {
      this.time = 0;
      return;
    }
    // the painted glove once it has loaded
    if (handTexture() && !(this.hand.children[0] instanceof Sprite)) {
      this.hand.removeChildren().forEach((c) => c.destroy());
      this.hand.addChild(pointingHand());
    }
    const s = (this.time += dt);
    if (!Array.isArray(pair)) {
      // taps along the finger: back up toward the wrist, then down onto the button
      const bob = Math.abs(Math.sin(s * 4)) * 26;
      const button = this.board.button(pair);
      this.hand.position.set(button.x - Math.sin(0.35) * bob, button.y - Math.cos(0.35) * bob);
      this.hand.alpha = 1;
      this.hand.scale.set(1);
      return;
    }
    this.drag(pair, s);
  }

  /** The rings round both cells of `pair`, the arc between them and the hand along it, `s`
   *  seconds into the pointing. */
  private drag(pair: [number, number], s: number): void {
    const turned = this.board.turned();
    const cellW = turned ? BALANCE.grid.cellH : BALANCE.grid.cellW;
    const cellH = turned ? BALANCE.grid.cellW : BALANCE.grid.cellH;
    const [from, to] = pair.map((slot) => this.board.cell(slot));
    const pulse = 0.5 + 0.5 * Math.sin(s * 5);
    const r = this.rings.clear();
    for (const c of [from, to]) {
      const x = c.x - cellW / 2 - 10;
      const y = c.y - cellH / 2 - 10;
      r.roundRect(x, y, cellW + 20, cellH + 20, 30).stroke({ width: 10, color: P.brassLight, alpha: 0.35 + 0.55 * pulse });
      r.roundRect(x, y, cellW + 20, cellH + 20, 30).stroke({ width: 3, color: LIGHT.edge, alpha: 0.6 });
    }
    const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 60 - 0.25 * Math.hypot(to.x - from.x, to.y - from.y) };
    drawArc(this.arc.clear(), from, mid, to);
    // drags along the arc, then lifts and starts again
    const cycle = (s % 1.8) / 1.8;
    const k = Math.min(1, Math.max(0, (cycle - 0.15) / 0.65));
    const p = quad(from, mid, to, k * k * (3 - 2 * k));
    this.hand.position.set(p.x, p.y);
    this.hand.alpha = cycle > 0.9 ? 1 - (cycle - 0.9) * 10 : Math.min(1, cycle * 10);
    this.hand.scale.set(cycle < 0.15 ? 1.08 - cycle * 0.5 : 1);
  }
}
