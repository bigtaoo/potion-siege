import { Graphics, type Sprite } from 'pixi.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { Battle } from '../../sim/battle';
import { FP } from '../../sim/math/fixed';
import { battleSetup, newMeta } from '../../sim/meta';
import type { Projectile } from '../../sim/types';
import { fakeArt } from '../fakeArt';
import { P } from '../kit/palette';
import { potionLook } from '../art';
import { ShotLayer, TRAIL, critOf } from './shots';

const LEAVE_HAND = 0.15;

function shot(o: Partial<Projectile> = {}): Projectile {
  const at = { x: 400 * FP, y: 900 * FP };
  return { id: 1, kind: 'fire', star: 1, ...at, px: at.x, py: at.y, targetId: 0, tx: 400 * FP, ty: 300 * FP, damage: 1, ...o };
}

function layer() {
  const shots = new ShotLayer();
  const b = new Battle(1, battleSetup(newMeta(), 1));
  const w = new Graphics();
  const draw = (list: Projectile[], t: number) => {
    b.projectiles = list;
    shots.draw(b, 1, t, w.clear());
    shots.art.end();
    return shots.art.children.filter((s) => s.visible) as Sprite[];
  };
  return { shots, w, draw };
}

describe('the heroes\' shots as drawn', () => {
  it('hands out where each shot gone since the frame before was drawn last, once', () => {
    const { shots, draw } = layer();
    draw([shot(), shot({ id: 2, x: 600 * FP, px: 600 * FP })], 0);
    expect(shots.landed).toEqual([]);
    draw([shot({ id: 2, x: 600 * FP, px: 600 * FP })], 0.1);
    expect(shots.landed).toEqual([{ x: 400, y: 900, crit: 0 }]);
    draw([], 0.2);
    expect(shots.landed).toEqual([{ x: 600, y: 900, crit: 0 }]);
    draw([], 0.3);
    expect(shots.landed).toEqual([]);
  });

  it('hands out what a crit dealt where it lands, and nothing for a plain shot or a side bolt', () => {
    const { shots, draw } = layer();
    const b = new Battle(1, battleSetup(newMeta(), 1));
    const plain = b.fixed.damage.fire[0];
    expect(critOf(b, shot({ damage: plain }))).toBe(0);
    expect(critOf(b, shot({ damage: Math.round(plain * 0.6) * 2 }))).toBe(0);
    expect(critOf(b, shot({ damage: plain * 2 }))).toBe(Math.round((plain * 2) / FP));
    draw([shot({ damage: plain * 2 })], 0);
    draw([], 0.1);
    expect(shots.landed[0].crit).toBe(Math.round((plain * 2) / FP));
  });

  it('draws placeholder shapes while there is no art', () => {
    const { w, draw } = layer();
    expect(draw([shot()], 0).length).toBe(0);
    expect(w.bounds.width).toBeGreaterThan(0);
  });

  describe('with the art', () => {
    beforeAll(fakeArt);

    it('throws a tumbling vial for every shot, and hides the vials of shots gone', () => {
      const { draw } = layer();
      const two = draw([shot(), shot({ id: 2, x: 600 * FP, px: 600 * FP })], 1);
      expect(two.map((s) => s.x)).toEqual([400, 600]);
      expect(two[0].rotation).not.toBe(two[1].rotation);
      expect(draw([shot({ id: 2 })], 1.1).length).toBe(1);
      expect(draw([], 1.2).length).toBe(0);
    });

    it('starts a thrown vial at the hand and eases it onto its true path', () => {
      const { shots, draw } = layer();
      shots.launch(1, -40, 20, 5);
      expect(draw([shot()], 5)[0].position).toMatchObject({ x: 360, y: 920 });
      const half = draw([shot()], 5 + LEAVE_HAND / 2)[0];
      expect(half.x).toBeCloseTo(390);
      expect(half.y).toBeCloseTo(905);
      expect(draw([shot()], 5 + LEAVE_HAND)[0].position).toMatchObject({ x: 400, y: 900 });
      // once on its path it stays there
      expect(draw([shot()], 5)[0].position).toMatchObject({ x: 400, y: 900 });
    });

    it('forgets the hands of launches long past, and all of them for a new battle', () => {
      const { shots, draw } = layer();
      shots.launch(1, -40, 0, 0);
      shots.launch(2, -40, 0, 1);
      // a second on, the first is long on its path; the second is just leaving the hand
      expect(draw([shot(), shot({ id: 2 })], 1).map((s) => s.x)).toEqual([400, 360]);
      shots.launch(3, -40, 0, 0);
      shots.clear();
      expect(draw([shot({ id: 3 })], 0)[0].x).toBe(400);
    });

    it('trails each vial with a short streak in the colours of its potion, edged in the palette line', () => {
      const { w, draw } = layer();
      draw([shot()], 1);
      const ins = w.context.instructions;
      const styles = ins.map((i) => (i.data as { style: { color: number } }).style.color);
      const look = potionLook('fire')!;
      expect(ins.map((i) => i.action)).toEqual(['fill', 'stroke', 'fill']);
      expect(styles).toEqual([look.glow[1], P.line, look.glow[2]]);
      // behind the vial, away from where it flies (the target is up the screen)
      expect(w.bounds.maxY).toBeCloseTo(900 + TRAIL.len + 2, 0);
    });
  });
});
