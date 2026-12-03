import { Container, Texture, type Sprite } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Enemy } from '../../sim/types';
import { noCanvas } from '../fakeArt';
import { turnView } from '../landView';
import { P } from '../kit/palette';
import { COLORS } from '../ui';
import { BAR, BAR_FADE, BAR_SHOWN, ELITE_BAR, EnemyMarks, SHADOW } from './enemyMarks';
import { readFxTier } from './impactTier';

function foe(o: Partial<Enemy> = {}): Enemy {
  return { id: 1, kind: 'grunt', x: 500, y: 800, radius: 40, hp: 100, maxHp: 100, ...o } as Enemy;
}

/** Every foe's art here is 3 wide by 4 high: a radius-40 one is drawn 152 x 114. */
const ASPECT = 0.75;

/** One frame of marks for `foes`: their shadows and bars. */
function frame(marks: EnemyMarks, foes: Enemy[]): void {
  marks.begin();
  for (const e of foes) {
    marks.shadow(e, ASPECT);
    marks.hp(e);
  }
  marks.end();
}

const shown = (pool: Container) => pool.children.filter((c) => c.visible) as Sprite[];

describe('the marks under and over each enemy', () => {
  beforeAll(noCanvas);
  afterEach(() => turnView(new Container(), false));

  it('gives every enemy a shadow, and a rimmed bar only to a hurt one, elite or not', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe(), foe({ id: 2, hp: 40 }), foe({ id: 3, elite: true })]);
    expect(shown(marks.shadows).length).toBe(3);
    // rim, back, red, its lit top
    const [rim, back, hp, lit] = shown(marks.bars);
    expect(shown(marks.bars).length).toBe(4);
    expect([rim.tint, back.tint, hp.tint]).toEqual([BAR.rimColor, P.line, COLORS.hp]);
    expect([back.height, rim.height]).toEqual([BAR.h, BAR.h + BAR.rim * 2]);
    expect(lit.height).toBeLessThan(hp.height);
  });

  it('drops the rim and the lit top below high quality, keeping the back and the red', () => {
    const marks = new EnemyMarks();
    readFxTier(() => 'low');
    try {
      frame(marks, [foe({ hp: 40 })]);
    } finally {
      readFxTier(() => 'high');
    }
    const bars = shown(marks.bars);
    expect(bars.map((b) => b.tint)).toEqual([P.line, COLORS.hp]);
    expect(bars[1].width / bars[0].width).toBeCloseTo(0.4);
  });

  it('fills the HP bar by what is left of it, and adds a jar bar above for a shield', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe({ hp: 25, shieldMax: 50, shield: 10 })]);
    const [, back, hp, , , jarBack, jar] = shown(marks.bars);
    expect(hp.width / back.width).toBeCloseTo(0.25);
    expect(jar.width / jarBack.width).toBeCloseTo(0.2);
    expect(jarBack.y).toBeLessThan(back.y - BAR.h);
  });

  it('leaves the HP just lost as a pale trail behind the red', () => {
    const marks = new EnemyMarks();
    marks.begin();
    marks.hp(foe({ hp: 25 }), 60);
    marks.end();
    const [, back, trail, hp] = shown(marks.bars);
    expect(trail.width / back.width).toBeCloseTo(0.6);
    expect(hp.width / back.width).toBeCloseTo(0.25);
    marks.begin();
    marks.hp(foe({ hp: 25 }), 250);
    marks.end();
    expect(shown(marks.bars)[2].width).toBe(back.width);
  });

  it('shows an untouched enemy whose shield is chipped, and an empty bar for one past dead', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe({ shieldMax: 50, shield: 49 }), foe({ id: 2, hp: -5 })]);
    const bars = shown(marks.bars);
    expect(bars.length).toBe(11);
    expect(bars[9].width).toBe(0);
  });

  it('keeps a bar BAR_SHOWN seconds after the last hit, then fades it out', () => {
    const marks = new EnemyMarks();
    const at = (now: number, hp: number) => {
      marks.now = now;
      frame(marks, [foe({ hp })]);
      return shown(marks.bars);
    };
    expect(at(1, 80)[0].alpha).toBe(1);
    expect(at(1 + BAR_SHOWN, 80)[0].alpha).toBe(1);
    expect(at(1 + BAR_SHOWN + BAR_FADE / 2, 80)[0].alpha).toBeCloseTo(0.5);
    expect(at(1 + BAR_SHOWN + BAR_FADE + 0.01, 80).length).toBe(0);
    // a new hit brings it back
    expect(at(5, 70)[0].alpha).toBe(1);
  });

  it('gives an elite a thicker, brighter bar, and sends the boss bar to the top of the screen', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe({ hp: 50, elite: true })]);
    const [rim, back] = shown(marks.bars);
    expect([back.height, rim.height, rim.tint]).toEqual([ELITE_BAR.h, ELITE_BAR.h + ELITE_BAR.rim * 2, ELITE_BAR.rimColor]);
    const boss = foe({ id: 9, kind: 'anvil', hp: 10 });
    marks.begin();
    marks.hp(boss, 40);
    marks.end();
    expect(shown(marks.bars).length).toBe(0);
    expect([marks.boss, marks.bossTrail]).toEqual([boss, 40]);
    marks.begin();
    marks.end();
    expect(marks.boss).toBeNull();
  });

  it('tells whether the enemy that just died was an elite, not one living beside it', () => {
    const marks = new EnemyMarks();
    const elite = foe({ elite: true });
    const plain = foe({ id: 2, x: 530 });
    frame(marks, [elite, plain]);
    // the plain one died right by the living elite
    expect(marks.diedElite('grunt', 530, 800, [elite])).toBe(false);
    // the elite died, a long step on from where it was drawn
    expect(marks.diedElite('grunt', 580, 800, [])).toBe(true);
    // each death is matched once, and only to its own kind
    expect(marks.diedElite('grunt', 500, 800, [])).toBe(false);
    frame(marks, [foe({ id: 3, kind: 'brute', elite: true })]);
    expect(marks.diedElite('grunt', 500, 800, [])).toBe(false);
    expect(marks.diedElite('brute', 500, 800, [])).toBe(true);
  });

  it('forgets the enemies no longer drawn', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe({ elite: true })]);
    frame(marks, []);
    expect(marks.diedElite('grunt', 500, 800, [])).toBe(false);
  });

  it('casts a flyer\'s shadow smaller and fainter', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe(), foe({ id: 2, kind: 'flyer' })]);
    const [walker, flyer] = shown(marks.shadows);
    expect(flyer.width).toBeLessThan(walker.width);
    expect(flyer.alpha).toBeLessThan(walker.alpha);
    expect(flyer.alpha).toBeGreaterThanOrEqual(SHADOW.faint);
  });

  it('casts a flat warm ellipse 0.7 of the figure wide, never black', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe()]);
    const [s] = shown(marks.shadows);
    expect(s.width).toBeCloseTo(114 * 0.7);
    expect(s.height).toBeCloseTo(114 * 0.7 * 0.22);
    expect([s.tint, s.alpha]).toEqual([0x1a120c, 0.28]);
  });

  it('hides the sprites a frame with fewer enemies no longer needs, and reuses them', () => {
    const marks = new EnemyMarks();
    frame(marks, [foe({ hp: 1 }), foe({ id: 2, hp: 1 })]);
    frame(marks, [foe({ hp: 1 })]);
    expect([marks.shadows.children.length, shown(marks.shadows).length]).toEqual([2, 1]);
    expect([marks.bars.children.length, shown(marks.bars).length]).toEqual([8, 4]);
    frame(marks, []);
    expect(shown(marks.shadows).length + shown(marks.bars).length).toBe(0);
  });

  it('puts the shadow at the feet and the bars above, on the screen, on a field on its side', () => {
    const marks = new EnemyMarks();
    const e = foe({ hp: 50 });
    frame(marks, [e]);
    const [upShadow, upBar] = [shown(marks.shadows)[0], shown(marks.bars)[0]];
    // at its feet (0.9 of the radius below it), and 0.06 of its width (114) down and right of them
    const off = 114 * 0.06;
    expect(upShadow.x).toBeCloseTo(e.x + off);
    expect(upShadow.y).toBeCloseTo(e.y + 36 + off);
    expect(upBar.y).toBeLessThan(e.y);
    turnView(new Container(), true);
    frame(marks, [e]);
    const [shadow, bar] = [shown(marks.shadows)[0], shown(marks.bars)[0]];
    // below on the screen is +x in the view, above is -x
    expect(shadow.x).toBeCloseTo(e.x + 36 + off);
    expect(shadow.y).toBeCloseTo(e.y - off);
    expect(bar.x).toBeLessThan(e.x);
    expect(bar.y).toBeGreaterThan(e.y);
  });
});

describe('the shadow disc', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('is baked once on a canvas where there is one', async () => {
    const calls: string[] = [];
    const ctx = { beginPath: () => calls.push('path'), arc: (...a: number[]) => calls.push(`arc ${a.slice(0, 3)}`), fill: () => calls.push('fill'), fillStyle: '' };
    const canvas = { width: 0, height: 0, getContext: () => ctx };
    const make = vi.fn(() => canvas);
    vi.stubGlobal('document', { createElement: make });
    const baked = new Texture({ source: Texture.WHITE.source });
    const from = vi.spyOn(Texture, 'from').mockReturnValue(baked);
    vi.resetModules();
    const { EnemyMarks: Fresh } = await import('./enemyMarks');
    const marks = new Fresh();
    frame(marks as EnemyMarks, [foe(), foe({ id: 2 })]);
    expect(shown(marks.shadows).map((s) => s.texture)).toEqual([baked, baked]);
    expect(make).toHaveBeenCalledOnce();
    expect(from).toHaveBeenCalledWith(canvas);
    expect([canvas.width, canvas.height, ctx.fillStyle]).toEqual([64, 64, '#fff']);
    expect(calls).toEqual(['path', 'arc 32,32,31', 'fill']);
  });
});
