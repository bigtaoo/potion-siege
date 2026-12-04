import 'pixi.js/events';
import { Container, EventBoundary, FederatedPointerEvent, Graphics } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { slotCenter } from '../../sim/battle';
import { BattleView } from '../BattleView';
import { fakeArt } from '../fakeArt';
import { commanderMid } from './commander';

beforeAll(fakeArt);

/** The view's layers as one list, its groups opened in order. */
const flat = (v: Container) => v.children.flatMap((g) => g.children);

describe('the battle view’s layer groups', () => {
  it('stacks the layers in four named groups, in the order they always stood', () => {
    const v = new BattleView();
    expect(v.children.map((c) => c.label)).toEqual(['ground', 'foes', 'heroes', 'overlay']);
    const p = v as any;
    const e = p.enemies;
    const order = [p.field.ground, p.scars, p.wall, p.finale, e.marks.shadows, p.under, p.fx.ground, e.dead, e.art, e.flash, p.world, p.tube, e.marks.bars, p.shots.art, p.fx.mid, p.grid, p.cmd.floor.circle, p.cmd.floor.glow, p.cmd.floor.shadow, p.heroArt, p.cmdArt, p.potions, p.heroes.badges, p.heroOver, p.cmdOver, p.fx.top, p.aim.g, p.cmd.count, p.cmd.castTap, p.cmd.hints, p.wallText, p.kills, p.floaters, p.drag, p.dragArt, p.dragPotions];
    const all = flat(v);
    const at = order.map((l) => all.indexOf(l));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

describe('the battle view’s touches', () => {
  /** The view under a stage root, its events found the way Pixi's renderer finds them. */
  function staged() {
    const v = new BattleView();
    const root = new Container();
    root.addChild(v);
    return { v, events: new EventBoundary(root) };
  }

  it('leaves its layers out of the hit testing: only the view takes a touch', () => {
    const { v } = staged();
    expect(v.interactiveChildren).toBe(false);
    for (const g of v.children) expect([g.eventMode, g.interactiveChildren]).toEqual(['none', false]);
  });

  it('still finds the view on the grid and on the commander, and nothing elsewhere', () => {
    const { v, events } = staged();
    const shapes = vi.spyOn(Graphics.prototype, 'containsPoint');
    const c = slotCenter(4);
    const mid = commanderMid();
    expect(events.hitTest(c.x, c.y)).toBe(v);
    expect(events.hitTest(mid.x, mid.y)).toBe(v);
    expect(events.hitTest(-50, -50)).toBe(null);
    // no drawn layer is asked whether it holds the point
    expect(shapes).not.toHaveBeenCalled();
    shapes.mockRestore();
  });

  it('hands a press, a move and a release on the grid to the view', () => {
    const { v, events } = staged();
    const got: string[] = [];
    for (const type of ['pointerdown', 'globalpointermove', 'pointerup'] as const) v.on(type, () => got.push(type));
    const c = slotCenter(4);
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
      const e = new FederatedPointerEvent(events);
      e.type = type;
      e.pointerType = 'mouse';
      e.global.set(c.x, c.y);
      e.screen.set(c.x, c.y);
      events.mapEvent(e);
    }
    expect(got).toEqual(['pointerdown', 'globalpointermove', 'pointerup']);
  });
});
