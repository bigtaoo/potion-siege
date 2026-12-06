// The commander under the wall, as the battle draws it: where it stands and where a tap casts,
// its raise-and-throw, its charge badge, the count over its head, the call to tap at its feet, and its
// flasks in the air.

import type { Graphics } from 'pixi.js';
import { getLocale, t as tr } from '../../i18n';
import type { Battle } from '../../sim/battle';
import { aimAt } from '../../sim/commander';
import { FP, ticks } from '../../sim/math/fixed';
import { BALANCE, type CommanderSkill } from '../../sim/types';
import { commanderTexture, potionLook, type SpriteLayer } from '../art';
import { aside, drawUpright, isLand } from '../landView';
import { INK } from '../potion';
import { drawHero } from '../shapes';
import { label } from '../ui';
import { LIGHT, P } from '../kit/palette';
import { MoveRest } from '../moveRest';
import { DESIGN_H } from '../viewport';
import { BAR_H, BAR_Y } from './wall';
import { CommanderHints, drawCellIcon, drawFullGlow } from './cmdHints';
import { CommanderFloor } from './cmdFloor';
import { DrawnFrom, bit } from './redraw';
import { SPELL_COLOR, spellSign } from './spellLook';

const C = BALANCE.commander;
const SKILLS: readonly CommanderSkill[] = ['bomb', 'frost', 'acid'];
/** Where the commander stands: feet on this point, below the wall between the two buttons. On a
 *  field turned on its side the buttons are in the band under it, so it stands in the middle of
 *  the strip behind the wall's health bar, a little below the field's middle, the wall's numbers
 *  over its head. */
const STAND = { x: C.x, feet: C.y };
const LAND_STAND = { x: C.x + 120, feet: (BAR_Y + BAR_H + DESIGN_H) / 2 };
export const CMD_HEIGHT = 180;
/** How far from the commander's middle a tap still casts. */
const CMD_TAP = 120;
/** The charge badge: up by the commander's raised flask (nearer on a turned field, where the
 *  wall's bar is close by). */
const BADGE = { dx: 100, landDx: 82, dy: -CMD_HEIGHT + 30, r: 34 };
/** The call to tap: across the commander's boots, clear of the wall's health bar, no wider
 *  than the gap between the two buttons, or than the strip behind the wall on a turned field. */
const TAP = { dy: -34, maxW: 340, landW: 250 };

/** The view point `dx` right of and `dy` below the commander's feet on the screen, filled into
 *  `out` (a new point unless given). */
export function byCommander(dx: number, dy: number, out = { x: 0, y: 0 }): { x: number; y: number } {
  const s = isLand() ? LAND_STAND : STAND;
  const p = aside(s.x, s.feet, dx, dy);
  out.x = p.x;
  out.y = p.y;
  return out;
}

/** The commander's middle. */
export const commanderMid = () => byCommander(0, -CMD_HEIGHT / 2);
/** The middle of its charge badge. */
export const badgeAt = () => byCommander(isLand() ? BADGE.landDx : BADGE.dx, BADGE.dy);
/** Seconds the commander's raise-and-throw takes. */
const CAST_TIME = 0.5;
/** How high the thrown flask arcs above its straight path. */
const FLASK_ARC = 320;
/** The potion each spell's flask is drawn as. */
const FLASK_LOOK = { bomb: 'fire', frost: 'ice', acid: 'poison' } as const;

/** Whether a tap at (x, y) is on the commander or its charge badge. */
export function onCommander(x: number, y: number): boolean {
  const mid = commanderMid();
  const badge = badgeAt();
  return Math.hypot(x - mid.x, y - mid.y) < CMD_TAP || Math.hypot(x - badge.x, y - badge.y) < BADGE.r * 1.8;
}

/** Its two labels go into the view under the wall's numbers. */
export class CommanderArt {
  /** How far it is through the summons that build the next cell, over its head. */
  readonly count = label('', 34, { stroke: { color: P.umber, width: 5 } });
  /** The call to tap once it is charged, at its feet. */
  readonly castTap = label('', 40, { stroke: { color: P.umber, width: 6 } });
  /** The first-time line over the count and the hand at a full badge. */
  readonly hints = new CommanderHints();
  /** The pop as a cell is built, running down. */
  pulse = 0;
  /** The commander's last cast, for the raise-and-throw; a summon gets a smaller nod. */
  cast: { at: number; skill: CommanderSkill } = { at: -99, skill: 'bomb' };
  nod = -99;
  /** Points about it for one frame's drawing: `at` is read as soon as it is filled in, `head` is
   *  kept to the end of the frame. */
  private readonly at = { x: 0, y: 0 };
  private readonly head = { x: 0, y: 0 };
  /** What the count over its head last said, by the summons left and the summons a cell takes. */
  private counted = '';
  /** The commander's flasks in the air, as the view throws them. */
  thrown: { x: number; y: number; at: number; flight: number; skill: CommanderSkill }[] = [];
  /** A spell is being aimed: the player has it in hand, so the hand showing how steps aside. */
  aiming = false;
  /** The player's last move: the hand waits it out (moveRest.ts). */
  private readonly rest = new MoveRest();
  /** The small words' growth on a small board (see textBoost). */
  private boost = 1;
  /** The chalk circle, the charged glow and the shadow at its feet, under the wall's potions. */
  readonly floor = new CommanderFloor();
  /** The marks over it were last drawn on `overOn`, from these. */
  private readonly overFrom = new DrawnFrom();
  private overOn: Graphics | null = null;

  /** A new battle: nothing cast, nothing in the air. */
  reset(): void {
    this.pulse = 0;
    this.cast = { at: -99, skill: 'bomb' };
    this.nod = -99;
    this.thrown = [];
  }

  /** Grows the count and the call to tap by `k` for a small board. */
  legible(k: number): void {
    this.boost = k;
    this.count.scale.set(k);
  }

  /** The commander under the wall at `t` seconds into the battle: how far it is through the
   *  summons that build the next cell, its charge, and its raise-and-throw. */
  draw(over: Graphics, art: SpriteLayer, b: Battle, dt: number, t: number): void {
    this.pulse = Math.max(0, this.pulse - dt * 1.5);
    const full = b.charge >= C.charge;
    const pop = 1 + this.pulse * 0.25;
    const feet = byCommander(0, 0, this.at);
    const tex = commanderTexture();
    this.floor.ground(feet.x, feet.y, tex !== undefined, CMD_HEIGHT);
    // charged: a golden glow behind it, pulsing, asking for the tap
    this.floor.glowAt(full ? byCommander(0, -CMD_HEIGHT * 0.45, this.at) : null, t);
    // the marks over it are drawn again only when they change (always while it is charged)
    const redraw = this.overChanged(over, b, full || !tex);
    if (redraw) over.clear();
    // a cast: it leans back, then flings the flask forward; a summon or a new cell: a quick nod up
    const c = (t - this.cast.at) / CAST_TIME;
    const n = (t - this.nod) / 0.3;
    let lean = 0;
    let lift = this.pulse * 0.6;
    if (c >= 0 && c < 1) {
      lean = c < 0.35 ? (-0.18 * c) / 0.35 : 0.22 * Math.sin(((c - 0.35) / 0.65) * Math.PI);
      lift = Math.sin(c * Math.PI);
    } else if (n >= 0 && n < 1) lift = Math.max(lift, Math.sin(n * Math.PI) * 0.35);
    if (tex) {
      const at = byCommander(0, -lift * 24, this.at);
      const s = art.put(tex, at.x, at.y, CMD_HEIGHT * pop * (1 + lift * 0.08));
      s.scale.y *= 1 + Math.sin(t * 2.2) * 0.03 + (full ? Math.abs(Math.sin(t * 6)) * 0.03 : 0);
      s.rotation = lean;
    } else {
      const at = byCommander(0, -CMD_HEIGHT / 2 - lift * 24, this.at);
      drawHero(over, 'arcane', at.x, at.y, 80 * pop);
    }
    if (redraw) this.drawCharge(over, b, full, t);
    const k = this.boost;
    const head = byCommander(0, -CMD_HEIGHT - 22, this.head);
    this.count.position.set(head.x, head.y);
    // once full, the call to tap across its boots on the skill's colour; the cell count stays
    // over its head
    const tap = full && !b.paused;
    this.castTap.visible = tap;
    const rested = this.rest.rested(b, dt);
    this.hints.pointAt(tap && !this.aiming && rested ? badgeAt() : null, BADGE.r * k, dt, {
      // where a tap would throw it: on the thickest crowd, pulled down the road out from under the HUD
      pick: () => {
        const at = aimAt(b, b.nextCast);
        return at && { x: at.x / FP, y: at.y / FP };
      },
      radius: C[b.nextCast].radius,
      color: SPELL_COLOR[b.nextCast],
    });
    if (tap) {
      const words = tr('castTap');
      if (this.castTap.text !== words) this.castTap.text = words;
      const maxW = isLand() ? TAP.landW : TAP.maxW;
      const s = Math.min(k, (maxW - 40 * k) / (this.castTap.width / this.castTap.scale.x));
      this.castTap.scale.set(s);
      const w = this.castTap.width + 40 * k;
      const h = 58 * k;
      const at = byCommander(0, TAP.dy, this.at);
      this.castTap.position.set(at.x, at.y);
      const color = SPELL_COLOR[b.nextCast];
      if (redraw) drawUpright(over, at.x, at.y, (ox, oy) => over.roundRect(ox - w / 2, oy - h / 2, w, h, h / 2).fill({ color, alpha: 0.95 }).stroke({ width: 4, color: P.umber }));
    }
    const next = b.summonsToNextCell();
    this.count.visible = next !== null;
    this.hints.showTip(next, head, k, b.paused ? 0 : dt);
    if (next === null) return;
    const per = C.summonsPerCell;
    if (redraw) {
      // one pill holding the cell's sign and the count, the pale stone on dark wood: alone on the
      // floorboards the sign was a grey square nobody could read
      drawUpright(over, head.x, head.y, (ox, oy) => over.roundRect(ox - 104 * k, oy - 25 * k, 162 * k, 50 * k, 25 * k).fill({ color: LIGHT.edge, alpha: 0.9 }));
      const icon = aside(head.x, head.y, -76 * k, 0);
      drawCellIcon(over, icon.x, icon.y, k);
    }
    const counted = `${per - next}/${per}|${getLocale()}`;
    if (counted !== this.counted) {
      this.counted = counted;
      this.count.text = tr('commanderNext', { n: per - next, total: per });
    }
  }

  /** Whether the marks over the commander on `over` need drawing again: always while they move
   *  (`moving`), else once the charge, the next spell, the count or the board's size changed. */
  private overChanged(over: Graphics, b: Battle, moving: boolean): boolean {
    if (over !== this.overOn || moving) this.overFrom.forget();
    this.overOn = over;
    if (moving) return true;
    return this.overFrom.changed(b.charge, SKILLS.indexOf(b.nextCast), this.boost, b.summonsToNextCell() ?? -1, bit(isLand()));
  }

  /** The charge badge by the commander's flask: a ring filling with kills around the next spell's
   *  sign; once full, the call to tap, the ring running down to the self-cast. */
  private drawCharge(g: Graphics, b: Battle, full: boolean, t: number): void {
    const { x, y } = badgeAt();
    const color = SPELL_COLOR[b.nextCast];
    const r = BADGE.r * this.boost * (full ? 1 + Math.abs(Math.sin(t * 6)) * 0.12 : 1);
    if (full) drawFullGlow(g, x, y, r, t);
    g.circle(x, y, r + 9).fill({ color: P.umber, alpha: 0.9 });
    g.circle(x, y, r).fill(full ? color : LIGHT.edge);
    const frac = full ? 1 - b.chargedFor / ticks(C.autoCast) : b.charge / C.charge;
    if (frac > 0) {
      const a0 = -Math.PI / 2;
      g.moveTo(x, y - r - 5).arc(x, y, r + 5, a0, a0 + Math.PI * 2 * Math.min(1, frac)).stroke({ width: 7, color: full ? 0xfff3c0 : color, cap: 'round' });
    }
    // the next spell's sign, so the player knows what is coming and can plan where it goes
    spellSign(g, b.nextCast, x, y, r / 34, full ? 0xfff8e8 : color);
  }

  /** The commander's flasks in the air, arcing from its hand onto their mark, spinning. */
  drawThrown(g: Graphics, t: number, shotArt: SpriteLayer): void {
    const hand = byCommander(40, -CMD_HEIGHT);
    for (const f of this.thrown) {
      const k = Math.min(1, (t - f.at) / f.flight);
      // the arc rises up the screen, whichever way the field lies
      const { x, y } = aside(hand.x + (f.x - hand.x) * k, hand.y + (f.y - hand.y) * k, 0, -FLASK_ARC * 4 * k * (1 - k));
      for (let i = 3; i >= 1; i--) {
        const trail = aside(x, y, 0, i * 18);
        g.circle(trail.x, trail.y, 18 - i * 3).fill({ color: SPELL_COLOR[f.skill], alpha: 0.25 * (4 - i) });
      }
      const look = potionLook(FLASK_LOOK[f.skill]);
      if (look) {
        const s = shotArt.put(look.body, x, y, 76);
        s.anchor.set(0.5);
        s.rotation = t * 12;
      } else g.circle(x, y, 22).fill(SPELL_COLOR[f.skill]).stroke({ width: 4, color: INK });
    }
  }
}
