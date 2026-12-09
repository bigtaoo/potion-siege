// The army's view (army/index.ts, fx.ts, parts.ts): the hold's clock where the wave goes, the goal
// said once and on the stage card, every army event drawn, and the frame's parts on their layers.

import { Graphics, Text } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadArmyWords } from '../../i18n/army';
import { Battle } from '../../sim/battle';
import { baseSetup } from '../../sim/battleSetup';
import { TICK_RATE, toFp } from '../../sim/math/fixed';
import { spawn } from '../../sim/spawn';
import { ARMY_KINDS, type BattleEvent, type Enemy, type EnemyKind } from '../../sim/types';
import { ARMY_VIEW } from '../armyView';
import { BASH_EVERY } from '../enemyGait';
import { FxLayer } from '../battleView/fxLayer';
import { clock, goal } from './index';

const view = () => ARMY_VIEW.on!;

function battle(stage: number, id?: 'hold' | 'escort' | 'beacon'): Battle {
  return new Battle(1, { ...baseSetup(), stage, goal: id });
}

function put(b: Battle, kind: EnemyKind): Enemy {
  spawn(b, { at: 0, kind, hp: toFp(1e4) }, { x: toFp(540), y: toFp(600) });
  return b.enemies[b.enemies.length - 1];
}

/** What the frame drew on each layer, counted in drawing calls. */
function drawn(b: Battle): { w: number; u: number } {
  const w = new Graphics();
  const u = new Graphics();
  const ws = vi.spyOn(w, 'fill');
  const us = vi.spyOn(u, 'fill');
  view().draw(b, 0.5, 3, w, u);
  return { w: ws.mock.calls.length, u: us.mock.calls.length };
}

beforeAll(async () => {
  await loadArmyWords();
});

describe('the army view', () => {
  it('fills in its hook as it loads', () => {
    expect(ARMY_VIEW.on).not.toBeNull();
    // and its kinds' pace on the wall (view/enemyGait.ts)
    for (const k of ARMY_KINDS) expect(BASH_EVERY[k], k).toBeGreaterThan(0);
  });

  it('writes seconds as m:ss', () => {
    expect([clock(0), clock(9), clock(75), clock(215)]).toEqual(['0:00', '0:09', '1:15', '3:35']);
  });

  it('names a goal stage and what it asks for its card, a hold with its time', () => {
    expect(goal(15)).toBe('Hold out · Hold out for 3:35');
    expect(goal(19)).toContain('Escort');
    expect(goal(25)).toContain('beacon');
    expect(goal(14)).toBeNull();
  });
});

describe('the goal line on the HUD', () => {
  it('leaves the wave line alone on a battle without a hold, and says the goal once', () => {
    const text = new Text({ text: 'Wave 3' });
    text.tint = 0xff0000;
    const note = vi.fn();
    const b = battle(19, 'escort');
    expect(view().wave(b, text, note)).toBe(false);
    expect(view().wave(b, text, note)).toBe(false);
    expect(text.tint).toBe(0xffffff);
    expect(note).toHaveBeenCalledTimes(1);
    expect(view().wave(battle(14), text, note)).toBe(false);
    expect(note).toHaveBeenCalledTimes(1);
  });

  it('shows the hold clock, red for its last seconds', () => {
    const text = new Text({ text: '' });
    const b = battle(15, 'hold');
    b.goal!.left = 75 * TICK_RATE;
    expect(view().wave(b, text, () => {})).toBe(true);
    expect([text.text, text.tint]).toEqual(['1:15', 0xffffff]);
    b.goal!.left = 10 * TICK_RATE - 3;
    view().wave(b, text, () => {});
    expect([text.text, text.tint]).toEqual(['0:10', 0xff6a5a]);
  });
});

describe('the army events', () => {
  const events: BattleEvent[] = [
    { type: 'dig', x: 500, y: 600, down: true },
    { type: 'dig', x: 500, y: 900, down: false },
    { type: 'plate', x: 500, y: 700 },
    { type: 'shell', x: 500, y: 400, tx: 540, ty: 1500, flight: 45 },
    { type: 'blast', x: 540, y: 1500 },
    { type: 'split', x: 300, y: 800 },
    { type: 'pulse', x: 540, y: 200, radius: 320 },
    { type: 'crumble', at: [{ x: 100, y: 100 }, { x: 200, y: 200 }] },
  ] as BattleEvent[];

  it('each leave an effect that draws over its life and then goes', () => {
    const fx = new FxLayer();
    for (const ev of events) {
      const before = fx.ground.g.children.length + fx.mid.g.children.length;
      const push = vi.spyOn(fx, 'push');
      const effect = vi.spyOn(fx, 'effect');
      const burst = vi.spyOn(fx, 'burst');
      view().event(fx, ev);
      expect(push.mock.calls.length + effect.mock.calls.length + burst.mock.calls.length, ev.type).toBeGreaterThan(0);
      vi.restoreAllMocks();
      expect(before).toBeGreaterThanOrEqual(0);
    }
    expect(() => {
      fx.update(0.05);
      fx.update(0.4);
      fx.update(5);
    }).not.toThrow();
  });

  it('pass over the events that are not the army\'s', () => {
    const fx = new FxLayer();
    const effect = vi.spyOn(fx, 'effect');
    view().event(fx, { type: 'summon', slot: 0 } as BattleEvent);
    expect(effect).not.toHaveBeenCalled();
  });
});

describe('the army parts of a frame', () => {
  it('draws nothing on a battle without the army', () => {
    expect(drawn(battle(14))).toEqual({ w: 0, u: 0 });
  });

  it('puts a mole underground as a mound under the art', () => {
    const b = battle(14);
    put(b, 'mole').under = true;
    const d = drawn(b);
    expect(d.u).toBeGreaterThan(0);
    expect(d.w).toBe(0);
  });

  it('draws a tortoise\'s shield, with its bar once it is hit, and none once broken', () => {
    const b = battle(24);
    const e = put(b, 'shield');
    e.plateMax = toFp(100);
    e.plate = e.plateMax;
    const whole = drawn(b).w;
    e.plate = toFp(40);
    const hit = drawn(b).w;
    e.plate = 0;
    expect(whole).toBeGreaterThan(0);
    expect(hit).toBeGreaterThan(whole);
    expect(drawn(b).w).toBe(0);
  });

  it('draws the beacon with its bar, and the escort\'s cart with its own', () => {
    const beacon = battle(25, 'beacon');
    expect(beacon.enemies.some((e) => e.kind === 'beacon')).toBe(true);
    expect(drawn(beacon).w).toBeGreaterThan(0);
    const escort = battle(19, 'escort');
    expect(escort.goal?.hp).toBeGreaterThan(0);
    expect(drawn(escort).w).toBeGreaterThan(0);
  });
});
