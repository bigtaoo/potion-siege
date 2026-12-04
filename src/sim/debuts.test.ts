// The debuts (debuts.ts): stage 2's flock, stage 3's first winder and stage 4's first elites.
import { describe, expect, it } from 'vitest';
import { debutsIn } from './debuts';
import { ticks } from './math/fixed';
import { Prng } from './math/prng';
import { BALANCE } from './types';
import { FIRST_STAGE, FIRST_WAVE, onStage, planWave, waveKinds } from './waves';

const D = BALANCE.debuts;
const E = BALANCE.enemies;
const worth = (s: { kind: keyof typeof E; gold?: number }) => (s.gold ?? 1000) * E[s.kind].gold;

describe('stage 2 flock', () => {
  it('turns the horde\'s second rush into flyers worth the same gold, the rest as on stage 1', () => {
    for (const seed of [1, 7, 42]) {
      const plain = planWave(1, new Prng(seed), 1);
      const debut = planWave(1, new Prng(seed), D.flyer.stage);
      expect(debut.length).toBe(plain.length);
      const at = ticks(BALANCE.waves.horde.rushes[D.flyer.rush]);
      let flyers = 0;
      debut.forEach((s, i) => {
        const was = plain[i];
        if (was.at !== at) return expect(s).toEqual(was);
        flyers++;
        expect(s.kind).toBe('flyer');
        expect(Math.abs(worth(s) - worth(was))).toBeLessThan(E.flyer.gold);
        expect(s.hp).toBe(Math.round((was.hp * 700) / 1000));
      });
      expect(flyers).toBeGreaterThan(10);
    }
  });

  it('names the flyer from stage 2 wave 1 and forecasts it there', () => {
    expect([FIRST_STAGE.flyer, FIRST_WAVE.flyer]).toEqual([D.flyer.stage, D.flyer.wave]);
    expect(waveKinds(1, D.flyer.stage)).toContain('flyer');
    expect(waveKinds(2, D.flyer.stage)).not.toContain('flyer');
    expect(onStage('flyer', 1)).toBe(false);
    expect(onStage('flyer', D.flyer.stage)).toBe(true);
  });
});

describe('stage 3 winder', () => {
  const winders = (wave: number, stage: number) => planWave(wave, new Prng(5), stage).filter((s) => s.kind === 'winder').length;

  it('brings one winder in the debut wave only, then none until its own stage', () => {
    expect(winders(D.winder.wave, D.winder.stage)).toBe(1);
    expect(winders(D.winder.wave + 1, D.winder.stage)).toBe(0);
    expect(winders(D.winder.wave, D.winder.stage + 1)).toBe(0);
    expect(winders(BALANCE.winder.wave, BALANCE.winder.stage)).toBe(1);
    expect(onStage('winder', D.winder.stage + 1)).toBe(false);
    expect(onStage('winder', D.winder.stage)).toBe(true);
    expect(waveKinds(D.winder.wave, D.winder.stage)).toContain('winder');
    expect(waveKinds(D.winder.wave + 1, D.winder.stage)).not.toContain('winder');
  });
});

describe('stage 4 elites', () => {
  it('trims every few of the second wave in gold, taking no dice', () => {
    const a = new Prng(9);
    const b = new Prng(9);
    const debut = planWave(D.elite.wave, a, D.elite.stage);
    const plain = planWave(D.elite.wave, b, D.elite.stage - 1).filter((s) => s.kind !== 'winder');
    expect(a.int(1_000_000)).toBe(b.int(1_000_000));
    expect(debut.map((s) => s.kind)).toEqual(plain.map((s) => s.kind));
    const elites = debut.filter((s) => s.elite).length;
    expect(elites).toBe(Math.floor(debut.length / D.elite.every));
    expect(planWave(D.elite.wave + 1, new Prng(9), D.elite.stage).some((s) => s.elite)).toBe(false);
  });

  it('leaves endless runs as they were', () => {
    for (const kind of ['flyer', 'winder', 'elite'] as const) {
      const d = D[kind];
      expect(debutsIn(kind, d.wave, d.stage)).toBe(true);
      expect(debutsIn(kind, d.wave, d.stage, true)).toBe(false);
    }
  });
});
