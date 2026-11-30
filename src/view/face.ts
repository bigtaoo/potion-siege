// A potion's face moving with it. Its eyes and mouth are parts of its rig copied over the bottle
// (tools/rig_parts.py): its eyes slide as it looks about, only as far as they can before the
// eyes painted under them show, and swell; its mouth opens wider. Its lids, a happy squint and
// its brows are strokes drawn over them (drawLids, from potionMarks.ts).

import type { Graphics } from 'pixi.js';
import type { Face } from './mood';
import type { PotionLook } from './potion';
import type { Rig } from './rig/rig';

/** What of a face is stroked over its eyes: its lids down 0-1, shut in a happy arc, one eye shut
 *  in a wink (-1 left, 1 right, 0 none), its brow (-1 angry, 1 worried), how big its eyes are, and
 *  how far they have slid, in design units. */
export interface Marks {
  lid: number;
  happy: boolean;
  wink: number;
  brow: number;
  eye: number;
  dx: number;
  dy: number;
}

export function newMarks(): Marks {
  return { lid: 0, happy: false, wink: 0, brow: 0, eye: 1, dx: 0, dy: 0 };
}

/** Whether there is anything to stroke over its eyes. */
export function marksShown(m: Marks): boolean {
  return m.lid > 0.01 || m.happy || m.wink !== 0 || Math.abs(m.brow) > 0.05;
}

/** Whether `m` is only its lids hung `lid` of the way down, as drawn at rest: eyes their own
 *  size, no brow, squint or wink. */
export function marksRest(m: Marks, lid: number): boolean {
  return m.lid === lid && !m.happy && m.wink === 0 && Math.abs(m.brow) <= 0.05 && m.eye === 1;
}

/** How much of the room they have the eyes use. A slide right uncovers their left edge, so it is
 *  the left room that bounds it. */
const SLACK = 0.9;

function clamp1(v: number): number {
  return Math.max(-1, Math.min(1, v));
}

/** Poses the eyes and mouth of `rig` for `face`, if it has them (the kinds not cut for one have
 *  none), and writes how far the eyes slid, in art pixels, into `out`. */
export function poseFace(rig: Rig, face: Face, out: { x: number; y: number }): void {
  out.x = out.y = 0;
  const l = rig.index('eyeL');
  const r = rig.index('eyeR');
  if (l >= 0 && r >= 0) {
    const a = rig.room(l);
    const b = rig.room(r);
    // both eyes slide together, as far as the tighter of them may
    const gx = clamp1(face.gx);
    const gy = clamp1(face.gy);
    out.x = gx * SLACK * (gx >= 0 ? Math.min(a[0], b[0]) : Math.min(a[2], b[2]));
    out.y = gy * SLACK * (gy >= 0 ? Math.min(a[1], b[1]) : Math.min(a[3], b[3]));
    for (const i of [l, r]) {
      const p = rig.pose[i];
      p.x = out.x;
      p.y = out.y;
      // never smaller than drawn: a shrunk copy would show the eye under it
      p.sx = p.sy = Math.max(1, face.eye);
    }
  }
  const m = rig.index('mouth');
  if (m >= 0) {
    const open = Math.max(1, face.mouth);
    const p = rig.pose[m];
    p.sy = open;
    p.sx = 1 + (open - 1) * 0.4;
  }
}

/** The lids, happy arcs and brows of `m` over the eyes of a potion `bh` tall, `at` placing a
 *  point of the art on it. */
export function drawLids(f: Graphics, look: PotionLook, bh: number, m: Marks, at: (fx: number, fy: number) => [number, number], line: number, ink: number): void {
  const bw = (bh * look.body.width) / look.body.height;
  for (const [ex, ey] of look.eyes) {
    const [x0, y0] = at(ex, ey);
    const cx = x0 + m.dx;
    const cy = y0 + m.dy;
    const rx = look.eyeSize[0] * bw * 1.15 * m.eye;
    const ry = look.eyeSize[1] * bh * 1.15 * m.eye;
    const side = ex < 0.5 ? -1 : 1;
    if (m.happy) {
      f.ellipse(cx, cy, rx, ry).fill(look.lid);
      f.moveTo(cx - rx * 0.8, cy + ry * 0.25).quadraticCurveTo(cx, cy - ry * 0.75, cx + rx * 0.8, cy + ry * 0.25).stroke({ width: line, color: ink, cap: 'round' });
    } else if (m.lid >= 0.999 || m.wink === side) {
      f.ellipse(cx, cy, rx, ry).fill(look.lid);
      f.moveTo(cx - rx * 0.8, cy).quadraticCurveTo(cx, cy + ry * 0.55, cx + rx * 0.8, cy).stroke({ width: line, color: ink, cap: 'round' });
    } else if (m.lid > 0.01) lid(f, cx, cy, rx, ry, m.lid, look.lid, line, ink);
    if (Math.abs(m.brow) > 0.05) brow(f, cx, cy, rx, ry, side, m.brow, line, ink);
  }
}

/** A lid `k` (0-1) of the way down an eye: the top of the ellipse down to a gently curved edge. */
function lid(f: Graphics, cx: number, cy: number, rx: number, ry: number, k: number, fill: number, line: number, ink: number): void {
  const s = 2 * k - 1;
  const yl = cy + ry * s;
  const hx = rx * Math.sqrt(Math.max(0, 1 - s * s));
  const a0 = Math.PI - Math.asin(s);
  const a1 = 2 * Math.PI + Math.asin(s);
  const sag = ry * 0.15;
  f.moveTo(cx + rx * Math.cos(a0), cy + ry * Math.sin(a0));
  for (let i = 1; i <= 10; i++) {
    const a = a0 + ((a1 - a0) * i) / 10;
    f.lineTo(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  }
  f.quadraticCurveTo(cx, yl + sag, cx - hx, yl).closePath().fill(fill);
  f.moveTo(cx - hx * 0.9, yl).quadraticCurveTo(cx, yl + sag, cx + hx * 0.9, yl).stroke({ width: line, color: ink, cap: 'round' });
}

/** A brow over an eye on `side` (-1 left, 1 right): angry (`k` -1) slants down to the middle of
 *  the face, worried (1) up. */
function brow(f: Graphics, cx: number, cy: number, rx: number, ry: number, side: number, k: number, line: number, ink: number): void {
  const y = cy - ry * 1.5;
  const inner = cx - side * rx;
  const outer = cx + side * rx * 0.9;
  f.moveTo(outer, y + k * ry * 0.25).lineTo(inner, y - k * ry * 0.6).stroke({ width: line * 1.3, color: ink, cap: 'round' });
}
