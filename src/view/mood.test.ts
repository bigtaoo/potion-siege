// How a potion carries itself: the calm idle every potion had, its temperament on top, and its
// face. The moves themselves are moves.test.ts.

import { describe, expect, it } from 'vitest';
import { beatAt, blinkAt, type Feel, mood, newMood, playOf } from './mood';
import { CALM, type Move, temper } from './temper';

function feel(over: Partial<Feel> = {}): Feel {
  return { t: 1.3, phase: 0.4, w: 0, r: 0, pop: 9, fused: false, pour: false, fear: 0, won: false, aim: 1, ...over };
}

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
    expect(m.face).toEqual({ gx: 0, gy: 0, eye: 1, mouth: 1, lid: 0, happy: false, wink: 0, brow: 0 });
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

  it('counts its plays, so every other one can be another move', () => {
    expect([0.5, 3.5, 6.5].map((t) => playOf(b, t, 0))).toEqual([0, 1, 2]);
    const vine = temper('vine');
    const still = { ...vine, fidget: null };
    // the yawn opens its mouth wide, the waggle throws its neck aside
    const yawn = mood(vine, feel({ t: 0.5 * vine.fidget!.len, phase: 0 }), newMood());
    const t = vine.fidget!.every + 0.45 * vine.fidget!.len;
    const waggle = mood(vine, feel({ t, phase: 0 }), newMood());
    expect(yawn.face.mouth).toBeGreaterThan(2);
    expect(waggle.face.mouth).toBe(1);
    expect(Math.abs(waggle.late - mood(still, feel({ t, phase: 0 }), newMood()).late)).toBeGreaterThan(0.1);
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
    const popping = mood(fire, feel({ pop: 0.4 + m.len * 0.25, fused: true }), newMood());
    expect(popping.face.happy).toBe(true);
    expect(popping.lift).toBeGreaterThan(0.05);
    expect(mood(fire, feel({ pop: 0.2, fused: true }), newMood()).face.happy).toBe(false);
    expect(mood(temper('metal'), feel({ pop: 0.6, fused: true }), newMood()).face.happy).toBe(false);
  });

  it('makes no merge move popping in from a summon or at the start', () => {
    const fire = temper('fire');
    const pop = 0.4 + fire.merge!.len * 0.25;
    expect(mood(fire, feel({ pop }), newMood()).face.happy).toBe(false);
  });

  it('leaves its neck behind through its merge move too', () => {
    const bolt = temper('lightning');
    const m = bolt.merge!;
    const still = { ...bolt, fidget: null, merge: null };
    let most = 0;
    for (let k = 0.05; k < 1; k += 0.05) {
      const f = feel({ t: 1, phase: 0, pop: 0.4 + m.len * k, fused: true });
      most = Math.max(most, Math.abs(mood(bolt, f, newMood()).late - mood(still, f, newMood()).late));
    }
    expect(most).toBeGreaterThan(0.02);
  });

  it('makes no move of its own while pouring into another potion', () => {
    for (const kind of ['wind', 'arcane', 'light'] as const) {
      const T = temper(kind);
      const f = feel({ t: 0.5 * T.fidget!.len, phase: 0, pour: true });
      const m = mood(T, f, newMood());
      expect(m.lift).toBe(0);
      expect(m.sx).toBeGreaterThan(0.9);
      expect(m.face.wink).toBe(0);
    }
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

describe('mood: the six later tempers', () => {
  it('levitates the arcane and wind potions, rising and sinking, never down to the ground', () => {
    for (const kind of ['arcane', 'wind'] as const) {
      const T = { ...temper(kind), fidget: null };
      const lifts = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((t) => mood(T, feel({ t }), newMood()).lift);
      expect(Math.min(...lifts)).toBeGreaterThan(T.float * 0.6);
      expect(Math.max(...lifts) - Math.min(...lifts)).toBeGreaterThan(T.float * 0.3);
    }
  });

  it('hangs its lids low when smug, sly or sleepy, and opens them with foes at the wall', () => {
    for (const kind of ['poison', 'arcane', 'vine'] as const) {
      const T = { ...temper(kind), fidget: null, blinkLen: 0 };
      expect(mood(T, feel(), newMood()).face.lid).toBeCloseTo(T.droop);
      expect(mood(T, feel({ fear: 1 }), newMood()).face.lid).toBeCloseTo(T.fear.squint);
    }
    expect(temper('poison').droop).toBeGreaterThan(temper('arcane').droop);
  });

  it('looks sidelong one way or the other, held a while', () => {
    const T = { ...temper('arcane'), fidget: null };
    const seen = new Set<number>();
    for (let k = 0; k < 40; k++) seen.add(mood(T, feel({ t: (k + 0.5) * T.glance, phase: 0 }), newMood()).face.gx);
    expect(seen).toEqual(new Set([-1, 0, 1]));
    const a = mood(T, feel({ t: 0.1, phase: 0 }), newMood()).face.gx;
    expect(mood(T, feel({ t: T.glance * 0.9, phase: 0 }), newMood()).face.gx).toBe(a);
  });

  it('winks as the light potion puffs its chest, and twirls the wind potion back to front', () => {
    const light = temper('light');
    expect(mood(light, feel({ t: 0.55 * light.fidget!.len, phase: 0 }), newMood()).face.wink).toBe(1);
    expect(mood(light, feel({ t: 0.55 * light.fidget!.len, phase: 0, w: 1 }), newMood()).face.wink).toBe(0);
    const wind = temper('wind');
    const half = mood(wind, feel({ t: 0.5 * wind.fidget!.len, phase: 0 }), newMood());
    expect(half.sx).toBeLessThan(-0.8);
    expect(half.sy).toBeGreaterThan(0.8);
  });

  it('twitches the lightning potion with its eyes darting faster than the fire one\'s', () => {
    const bolt = temper('lightning');
    expect(bolt.glance).toBeLessThan(temper('fire').glance);
    const twitch = mood(bolt, feel({ t: 0.25 * bolt.fidget!.len, phase: 0 }), newMood());
    expect(Math.abs(twitch.rot - mood({ ...bolt, fidget: null }, feel({ t: 0.25 * bolt.fidget!.len, phase: 0 }), newMood()).rot)).toBeGreaterThan(0.03);
  });
});
