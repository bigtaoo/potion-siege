// The potions page: each potion a row, its name and level, then its four star forms from one star
// to the ultimate (the ones not in the game yet greyed out and locked) under one row of stars, and
// its temperament in a line under them.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { heroUnlocked, unlockFloor, unlockStage, type MetaSave } from '../../sim/meta';
import { BALANCE, HERO_KINDS, type HeroKind } from '../../sim/types';
import { potionLook } from '../art';
import { scrollList } from '../scroll';
import { bottle, fit, flask, ink, LIGHT, lightTile, lock, P } from '../kit';
import { INK, star, stillPotion } from '../potion';
import { starGlow, starGrow } from '../starForm';
import { COLORS, HERO_COLORS, label } from '../ui';
import { board, FOOT, GAP, GREY, HEAD, type CodexArea } from './common';

/** Room the row of stars over the forms takes. */
const STARS = 52;
/** A row's height: as tall as the page allows between these. Under ROW_MIN the bottles and name
 *  plates stop reading, so the rows that don't fit scroll instead. */
const ROW_MIN = 150;
const ROW_MAX = 250;
/** The list window's margin over the first row and under the last, for the tiles' edges. */
const EDGE = 4;

/** How far down the rows are scrolled, kept while the codex stays open. */
let scrolled = 0;

/** Back to the top for the page's next build: when it is turned to or the codex left. */
export function scrollForms(): void {
  scrolled = 0;
}

/** Every potion a row, as tall as the page allows within a roomy cap and a readable floor; on a
 *  wide page in two columns side by side, each under its own row of stars. The board ends under
 *  the last row, or at the page's foot with the rows scrolling under the stars. */
export function potionsPage(root: Container, m: MetaSave, a: CodexArea, top: number): void {
  const cols = a.wide ? 2 : 1;
  const w = a.wide ? Math.min(2000, a.w - 80) : Math.min(1000, a.w - 60);
  const gap = a.wide ? GAP : 22;
  const n = Math.ceil(HERO_KINDS.length / cols);
  const room = a.y + a.h - 24 - top - HEAD - STARS - FOOT;
  const rh = Math.min(ROW_MAX, Math.max(ROW_MIN, (room - gap * (n - 1)) / n));
  const rowsH = n * rh + (n - 1) * gap;
  const listH = Math.min(rowsH, room);
  const h = HEAD + STARS + listH + FOOT;
  const c = board(t('codex.heroes'), w, h);
  c.position.set(a.x + a.w / 2, top + h / 2);
  const colGap = 30;
  const rw = (w - 60 - colGap * (cols - 1)) / cols;
  // in the list's units: the window runs 15 px in from the board's sides, room for the thumb
  const colX = (j: number) => 15 + rw / 2 + j * (rw + colGap);
  const { x0, slotW, sw } = slots(rw, rh);
  const g = new Graphics();
  // over the list, in the board's units
  const starY = -h / 2 + HEAD + STARS / 2 - 6;
  for (let j = 0; j < cols; j++) for (let s = 1; s <= BALANCE.maxStar; s++) stars(g, colX(j) - w / 2 + 15 + x0 + slotW * (s - 0.5), starY, s, slotW);
  c.addChild(g);
  const list = scrollList(w - 30, listH + 2 * EDGE, scrolled, (y) => (scrolled = y));
  list.view.position.set(-w / 2 + 15, -h / 2 + HEAD + STARS - EDGE);
  // every name at the size of the longest, so the column reads as one
  const names = HERO_KINDS.map((kind) => label(t(`hero.${kind}`), Math.min(38, rh * 0.3), { stroke: { color: P.line, width: 7 } }));
  const k = Math.min(1, ...names.map((n) => (sw - 24) / n.width));
  HERO_KINDS.forEach((kind, i) => {
    names[i].scale.set(k);
    const r = heroRow(m, kind, rw, rh, names[i]);
    r.position.set(colX(Math.floor(i / n)), EDGE + rh / 2 + (i % n) * (rh + gap));
    list.content.addChild(r);
  });
  list.fill(rowsH + 2 * EDGE);
  scrolled = list.offset;
  c.addChild(list.view);
  root.addChild(c);
}

/** How wide a row's name plate is, where its forms start and how wide each form's slot is:
 *  shared by the rows and the stars over them. */
function slots(rw: number, rh: number): { sw: number; x0: number; slotW: number } {
  const sw = Math.min(300, rw * 0.32, rh * 2.2);
  const x0 = -rw / 2 + 20 + sw;
  return { sw, x0, slotW: (rw / 2 - 10 - x0) / BALANCE.maxStar };
}

/** A potion's `name` and level, then its forms from one star to the ultimate. */
function heroRow(m: MetaSave, kind: HeroKind, rw: number, rh: number, name: Text): Container {
  const look = potionLook(kind);
  const open = heroUnlocked(m, kind);
  const r = new Container();
  r.addChild(lightTile(rw, rh, 22));
  const { sw, x0, slotW } = slots(rw, rh);
  const sx = -rw / 2 + 10 + sw / 2;
  const ph = rh - 20;
  r.addChild(new Graphics().roundRect(-rw / 2 + 10, -ph / 2, sw, ph, 16).fill(open ? HERO_COLORS[kind] : GREY).stroke({ width: 4, color: LIGHT.edge }));
  name.position.set(sx, -ph * 0.17);
  const at = unlockStage(kind);
  const floor = unlockFloor(kind);
  const shut = at ? t('stage', { n: at }) : floor ? t('floor', { n: floor }) : t('codex.locked');
  const sub = fit(label(open ? t('level', { n: m.heroes[kind] }) : shut, Math.min(30, rh * 0.25), { fill: P.cream, stroke: { color: P.line, width: 6 } }), sw - (open ? 24 : 64));
  // a locked one's line is just the stage (or tower floor) that opens it, short enough to stay big, with room on
  // its left for the lock
  sub.position.set(open ? sx : sx + 20, ph * 0.23);
  r.addChild(name, sub);

  // the temperament along the bottom, under the forms
  const lh = Math.min(30, Math.max(22, rh * 0.22));
  const formsW = rw / 2 - 10 - x0;
  const temper = fit(ink(t(`temper.${kind}`), lh), formsW - 16);
  temper.anchor.set(0.5);
  temper.position.set(x0 + formsW / 2, ph / 2 - lh * 0.55);
  r.addChild(temper);
  // the forms go by the slot's size, its narrow side on a portrait page
  const slotH = ph - lh - 8;
  const mid = -ph / 2 + slotH / 2;
  const u = Math.min(slotH, slotW * 1.1);
  const feet = mid + u * 0.42;
  // the slots, then the glow behind each bottle
  const back = new Graphics();
  const glow = new Graphics();
  const potions = new Container();
  const over = new Container();
  r.addChild(back, glow);
  for (let s = 1; s <= BALANCE.maxStar; s++) {
    const cx = x0 + slotW * (s - 0.5);
    back.roundRect(cx - slotW / 2 + 6, -ph / 2, slotW - 12, slotH, 14).fill({ color: P.paperDark, alpha: 0.55 });
    if (!open || (!look && s < BALANCE.maxStar)) {
      // a potion still waiting for its art stands in coloured flasks
      flasks(r, cx, feet, s, u, open ? HERO_COLORS[kind] : undefined);
    } else if (look && s < BALANCE.maxStar) {
      // one bottle, bigger, crowned and glowing more with each star, as on the field
      const fh = u * 0.5 * starGrow(s);
      const bh = fh * 1.05 * (look.size ?? 1);
      starGlow(glow, s, cx, feet - bh * 0.45, bh, look.glow[1], 1, 0, 0);
      r.addChild(new Graphics().ellipse(cx, feet - 2, fh * 0.32, fh * 0.08).fill({ color: P.shade, alpha: 0.32 }));
      potions.addChild(stillPotion(look, { x: cx, feet, height: fh, alpha: 1, dim: false, phase: s, time: 0, wind: 0, since: 9, pop: 1, star: s }));
    } else {
      // the ultimate, big, in its golden aura
      const cy = feet - u * 0.3;
      over.addChild(new Graphics().circle(cx, cy, u * 0.34).fill({ color: COLORS.gold, alpha: 0.35 }).circle(cx, cy, u * 0.24).fill({ color: 0xfff3c0, alpha: 0.4 }));
      const b = bottle(kind, u * 0.72);
      b.position.set(cx, cy);
      over.addChild(b);
    }
  }
  r.addChild(potions, over);
  if (!open) {
    const l = lock(P.cream, GREY);
    l.scale.set(0.5);
    l.position.set(sx - sub.width / 2 - 22, sub.y + 4);
    r.addChild(l);
    r.alpha = 0.85;
  }
  return r;
}

/** A form's star count, over its column `w` wide: closer and smaller where four would not fit. */
function stars(g: Graphics, cx: number, y: number, n: number, w: number): void {
  const step = Math.min(30, (w - 12) / n);
  for (let i = 0; i < n; i++) star(g, cx + (i - (n - 1) / 2) * step, y, step / 2, 0, [P.brass, P.brass, P.brassLight], 3);
}

/** Grey flask silhouettes standing in for a locked potion: one to three small ones, then one
 *  big one. With `color`, an unlocked potion without its art yet, filled and with faces. */
function flasks(r: Container, cx: number, feet: number, n: number, rh: number, color?: number): void {
  const g = new Graphics();
  const one = (x: number, h: number) => {
    if (color !== undefined) {
      flask(g, x, feet, h, color, true);
      return;
    }
    const bw = h * 0.36;
    g.roundRect(x - bw * 0.3, feet - h, bw * 0.6, h * 0.34, 4).fill(GREY).stroke({ width: 3, color: INK });
    g.circle(x, feet - h * 0.36, bw).fill(GREY).stroke({ width: 3, color: INK });
  };
  if (n === BALANCE.maxStar) one(cx, rh * 0.62);
  else for (let i = 0; i < n; i++) one(cx + (i - (n - 1) / 2) * rh * 0.24, rh * 0.42);
  r.addChild(g);
  if (color !== undefined) return;
  const q = label('?', rh * 0.2, { fill: P.cream, stroke: { color: INK, width: 4 } });
  q.position.set(cx, feet - (n === BALANCE.maxStar ? rh * 0.22 : rh * 0.15));
  r.addChild(q);
}
