import { beforeAll, describe, expect, it } from 'vitest';
import type { Container } from 'pixi.js';
import { BattleView } from '../BattleView';
import { fakeArt } from '../fakeArt';

beforeAll(fakeArt);

/** The view's layers as one list, its groups opened in order. */
const flat = (v: Container) => v.children.flatMap((g) => g.children);

describe('the battle view’s layer groups', () => {
  it('stacks the layers in four named groups, in the order they always stood', () => {
    const v = new BattleView();
    expect(v.children.map((c) => c.label)).toEqual(['ground', 'foes', 'heroes', 'overlay']);
    const p = v as any;
    const e = p.enemies;
    const order = [p.field.ground, p.scars, p.wall, p.finale, e.marks.shadows, p.under, p.fx.ground, e.dead, e.art, e.flash, p.world, e.marks.bars, p.shots.art, p.fx.mid, p.grid, p.heroArt, p.cmdArt, p.potions, p.heroOver, p.cmdOver, p.fx.top, p.aim.g, p.cmd.count, p.cmd.castTap, p.cmd.hints, p.wallText, p.kills, p.floaters, p.drag, p.dragArt, p.dragPotions];
    const all = flat(v);
    const at = order.map((l) => all.indexOf(l));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});
