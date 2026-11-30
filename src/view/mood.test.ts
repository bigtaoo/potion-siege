// How a potion carries itself: the calm idle every potion had, the moves the others make, and
// their faces.

import { describe, expect, it } from 'vitest';
import { beatAt, blinkAt, type Feel, mood, newMood, type Step, step } from './mood';
import { CALM, type Move, temper } from './temper';

function feel(over: Partial<Feel> = {}): Feel {
  return { t: 1.3, phase: 0.4, w: 0, r: 0, pop: 9, fear: 0, won: false, aim: 1, ...over };
}

const rest = (): Step => ({ lift: 0, rot: 0, sq: 0, gy: 0 });

describe('mood: the calm idle', () => {
  it('sways, breathes, winds up and recoils exactly as every potion did', () => {
    for (const [t, w, r] of [
      [0.5, 0, 0],
      [2.9, 0.7, 0],
      [4.1, 0, 0.6],
    ]) {
      const m = mood(CALM, feel({ t, w, r }), newMood());
      const breath = Math.sin(t * 3.2);
      expect(m.lift).toBeCloseTo(r * 0.14);
      expect(m.rot).toBeCloseTo(Math.sin(t * 1.7) * 0.04 - w * 0.22 + r * 0.1);
      expect(m.sx).toBeCloseTo(1 - breath * 0.025 + w * 0.16 - r * 0.08);
      expect(m.sy).toBeCloseTo(1 + breath * 0.03 - w * 0.2 + r * 0.16);
      expect(m.late).toBeCloseTo((Math.sin((t - 0.19) * 1.7) - Math.sin(t * 1.7)) * 0.04 * 6);
      expect(m.breath).toBeCloseTo(breath);
      expect(m.beat).toBe(t);
    }
  });

  it('keeps its face as drawn but for its blink, whatever happens', () => {
    const m = mood(CALM, feel({ t: 0.5, w: 0.8, fear: 1, won: true, pop: 0.5 }), newMood());
    expect(m.face).toEqual({ gx: 0, gy: 0, eye: 1, mouth: 1, lid: 0, happy: false, brow: 0 });
  });

  it('blinks shut for 3.5 % of its old blink cycle', () => {
    let shut = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const v = blinkAt(CALM, (i / n) * 100, 0.3);
      expect([0, 1]).toContain(v);
      shut += v;
    }
    expect(shut / n).toBeCloseTo(0.035, 2);
  });
});

describe('step', () => {
  it('starts and ends every move at rest', () => {
    for (const move of ['hops', 'shiver', 'stomp', 'rock'] as Move[]) {
      for (const f of [0, 1]) {
        const s = step(move, f, 1, rest());
        expect(Math.abs(s.lift) + Math.abs(s.rot) + Math.abs(s.sq) + Math.abs(s.gy)).toBeLessThan(1e-6);
      }
    }
  });

  it('hops twice, up between and squashed where they touch down', () => {
    expect(step('hops', 0.25, 0.1, rest()).lift).toBeCloseTo(0.1);
    expect(step('hops', 0.75, 0.1, rest()).lift).toBeCloseTo(0.1);
    const down = step('hops', 0.5, 0.1, rest());
    expect(down.lift).toBeCloseTo(0);
    expect(down.sq).toBeGreaterThan(0);
  });

  it('stomps: rises looking up, slams down, squashes flat and nods', () => {
    const up = step('stomp', 0.5, 0.05, rest());
    expect(up.lift).toBeGreaterThan(0.04);
    expect(up.gy).toBeLessThan(0);
    const landed = step('stomp', 0.7, 0.05, rest());
    expect(landed.lift).toBe(0);
    expect(landed.sq).toBeGreaterThan(0);
    expect(landed.gy).toBeGreaterThan(0.5);
  });

  it('shivers and rocks without leaving the ground', () => {
    const shiver = step('shiver', 0.53, 1, rest());
    const rock = step('rock', 0.25, 1, rest());
    expect(shiver.lift + rock.lift).toBe(0);
    expect(Math.abs(shiver.rot)).toBeGreaterThan(0);
    expect(rock.rot).toBeCloseTo(0.08);
  });
});

describe('beatAt', () => {
  const b = { move: 'hops' as Move, every: 3, len: 1, amp: 1 };

  it('runs 0-1 through each play and is -1 between them', () => {
    expect(beatAt(b, 0.5, 0)).toBeCloseTo(0.5);
    expect(beatAt(b, 2, 0)).toBe(-1);
    expect(beatAt(b, 3.25, 0)).toBeCloseTo(0.25);
  });

  it('plays out of step with its neighbours, and before its clock starts', () => {
    expect(beatAt(b, 0.5, 1)).toBe(-1);
    expect(beatAt(b, -2.5, 0)).toBeCloseTo(0.5);
  });
});

describe('blinkAt', () => {
  it('closes and opens a long blink slowly, shut through its middle', () => {
    const ice = temper('ice');
    const into = (k: number) => blinkAt(ice, k * ice.blinkLen, 0);
    expect(into(0.05)).toBeGreaterThan(0);
    expect(into(0.05)).toBeLessThan(1);
    expect(into(0.5)).toBe(1);
    expect(into(1.2)).toBe(0);
  });
});

describe('mood: the tempers', () => {
  it('bobs the fire potion on the spot and keeps the others on the ground at idle', () => {
    const lifts = (kind: 'fire' | 'ice' | 'metal') => {
      let top = 0;
      // between its fidgets
      for (let t = 1; t < 2.3; t += 0.01) top = Math.max(top, mood(temper(kind), feel({ t, phase: 0 }), newMood()).lift);
      return top;
    };
    expect(lifts('fire')).toBeGreaterThan(0.01);
    expect(lifts('ice')).toBe(0);
    expect(lifts('metal')).toBe(0);
  });

  it('plays its fidget at idle, and a throw stills it', () => {
    const metal = temper('metal');
    // half way through its stomp, rising
    const t = 0.5 * metal.fidget!.len;
    const idle = mood(metal, feel({ t, phase: 0 }), newMood());
    const busy = mood(metal, feel({ t, phase: 0, w: 1 }), newMood());
    expect(idle.lift).toBeGreaterThan(0.02);
    expect(busy.lift).toBe(0);
  });

  it('frowns as the fire potion winds up, and shouts at the release', () => {
    const fire = temper('fire');
    const wind = mood(fire, feel({ t: 1.8, phase: 0, w: 1 }), newMood());
    expect(wind.face.brow).toBe(-1);
    const thrown = mood(fire, feel({ t: 1.8, phase: 0, r: 1 }), newMood());
    expect(thrown.face.mouth).toBeCloseTo(1.4);
    expect(thrown.lift).toBeGreaterThan(mood(CALM, feel({ t: 1.8, r: 1 }), newMood()).lift);
  });

  it('looks where it throws', () => {
    const fire = temper('fire');
    const right = mood(fire, feel({ w: 1, aim: 1 }), newMood());
    const left = mood(fire, feel({ w: 1, aim: -1 }), newMood());
    expect(right.face.gx).toBeCloseTo(1);
    expect(left.face.gx).toBeCloseTo(-1);
    expect(right.face.gy).toBeLessThan(0);
    expect(right.turn).toBeGreaterThan(0);
    expect(left.turn).toBeLessThan(0);
  });

  it('shuts the ice potion\'s eyes at the release, and squints the metal one\'s as it winds up', () => {
    expect(mood(temper('ice'), feel({ r: 1 }), newMood()).face.lid).toBe(1);
    expect(mood(temper('metal'), feel({ t: 2.5, phase: 0, w: 1 }), newMood()).face.lid).toBeCloseTo(0.35);
  });

  it('keeps the shy one looking down and the darting one hopping between held spots', () => {
    expect(mood(temper('ice'), feel({ t: 2 }), newMood()).face.gy).toBeCloseTo(0.8);
    const fire = temper('fire');
    const a = mood(fire, feel({ t: 0.1, phase: 0 }), newMood()).face.gx;
    expect(mood(fire, feel({ t: 0.6, phase: 0 }), newMood()).face.gx).toBe(a);
    const spots = new Set<number>();
    for (let k = 0; k < 10; k++) spots.add(mood(fire, feel({ t: k * 0.7 + 0.1, phase: 0 }), newMood()).face.gx);
    expect(spots.size).toBeGreaterThan(5);
    for (const g of spots) expect(Math.abs(g)).toBeLessThanOrEqual(1);
  });

  it('trembles and frowns with foes at the wall', () => {
    const fire = temper('fire');
    const calm = mood(fire, feel({ t: 1.5, phase: 0 }), newMood());
    const scared = mood(fire, feel({ t: 1.5, phase: 0, fear: 1 }), newMood());
    expect(scared.face.brow).toBe(-1);
    expect(scared.rot).not.toBeCloseTo(calm.rot, 4);
    expect(mood(temper('ice'), feel({ fear: 1 }), newMood()).face.eye).toBeCloseTo(1.1);
    expect(mood(temper('metal'), feel({ t: 2.5, phase: 0, fear: 1 }), newMood()).face.lid).toBeCloseTo(0.3);
  });

  it('pops out of a merge with its own move, eyes shut happily', () => {
    const fire = temper('fire');
    const m = fire.merge!;
    const popping = mood(fire, feel({ pop: 0.4 + m.len * 0.25 }), newMood());
    expect(popping.face.happy).toBe(true);
    expect(popping.lift).toBeGreaterThan(0.05);
    expect(mood(fire, feel({ pop: 0.2 }), newMood()).face.happy).toBe(false);
    expect(mood(temper('metal'), feel({ pop: 0.6 }), newMood()).face.happy).toBe(false);
  });

  it('dances once the battle is won', () => {
    const ice = temper('ice');
    const won = mood(ice, feel({ t: 0.4, phase: 0, won: true }), newMood());
    expect(won.face.happy).toBe(true);
    expect(Math.abs(won.rot)).toBeGreaterThan(0.05);
    // between its stomps the metal potion stands still, happy
    const metal = temper('metal');
    const still = mood(metal, feel({ t: metal.win!.len + 0.1, phase: 0, won: true }), newMood());
    expect(still.face.happy).toBe(true);
    expect(still.lift).toBe(0);
  });
});
