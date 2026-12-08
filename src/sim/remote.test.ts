// The remote config in the sim (remote.ts): a table's overrides on the balance and back, the
// setup recording them, and replays re-running with their own numbers: the S12 "first stage from
// six waves to five, without a rebuild" case, and an old replay with none.

import { afterEach, describe, expect, it } from 'vitest';
import { battleSetup, type BattleSetup } from './battleSetup';
import { playOut } from './bot';
import { newMeta } from './metaSchema';
import { activeRemote, applyRemote, flag, withRemote, type RemoteInEffect } from './remote';
import { checkReplay, playReplay, takeReplay } from './replay';
import { BALANCE, type HeroKind } from './types';
import { waveCount } from './waves';

const RAMP5: RemoteInEffect = { id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } };

afterEach(() => {
  applyRemote(null);
});

/** Stage 1's setup made strong enough that the bot wins it for sure. */
function strong(): BattleSetup {
  const s = battleSetup(newMeta(), 1);
  const dmg = Object.fromEntries(Object.entries(s.heroDamage).map(([k, v]) => [k, v * 30])) as Record<HeroKind, number>;
  return { ...s, heroDamage: dmg, wallHp: s.wallHp * 10 };
}

describe('applyRemote', () => {
  it('sets the allowed numbers, and puts every one back on the way out', () => {
    const before = JSON.stringify([BALANCE.waves, BALANCE.meta.stageHpScale, BALANCE.meta.reward, BALANCE.endless.hpScale]);
    expect(waveCount(1)).toBe(6);
    applyRemote({
      id: 'mix',
      set: {
        'waves.ramp': [5],
        'meta.stageHpScale.1': 0.8,
        'meta.stageHpScale.3': 1.5,
        'meta.reward.winBonus': 70,
        'endless.hpScale': 0.9,
      },
    });
    expect(waveCount(1)).toBe(5);
    // a short ramp changes only the stages it names: stage 2 keeps its built-in 7
    expect(waveCount(2)).toBe(7);
    expect(BALANCE.meta.stageHpScale[1]).toBe(0.8);
    expect(BALANCE.meta.reward.winBonus).toBe(70);
    expect(BALANCE.endless.hpScale).toBe(0.9);
    applyRemote(RAMP5);
    expect(BALANCE.meta.stageHpScale[1]).toBeUndefined();
    expect(BALANCE.meta.reward.winBonus).toBe(55);
    expect(waveCount(1)).toBe(5);
    applyRemote(null);
    expect(JSON.stringify([BALANCE.waves, BALANCE.meta.stageHpScale, BALANCE.meta.reward, BALANCE.endless.hpScale])).toBe(before);
    expect(activeRemote()).toBeNull();
  });

  it('lays a ramp over the built-in one index by index, and a longer one goes on past it', () => {
    applyRemote({ id: 'long', set: { 'waves.ramp': [5, 7, 8, 9, 10, 11] } });
    expect([1, 2, 5, 6, 7].map(waveCount)).toEqual([5, 7, 10, 11, BALANCE.waves.count]);
    applyRemote({ id: 'mid', set: { 'waves.ramp': [6, 9] } });
    expect(BALANCE.waves.ramp).toEqual([6, 9, 8, 9]);
  });

  it('takes nothing the rules refuse, even from a replay', () => {
    const count = BALANCE.waves.count;
    const got = applyRemote({ id: 'evil', set: { 'waves.count': 2, 'waves.ramp': [1], 'meta.reward.perWave': 6 } });
    expect(got).toEqual({ id: 'evil', set: { 'meta.reward.perWave': 6 } });
    expect(BALANCE.waves.count).toBe(count);
    expect(waveCount(1)).toBe(6);
    expect(applyRemote({ id: '', set: { 'meta.reward.perWave': 6 } })).toBeNull();
    expect(applyRemote({ id: 'x', set: null as unknown as RemoteInEffect['set'] })).toEqual({ id: 'x', set: {} });
  });

  it('goes into every battle setup while it is in effect, and not otherwise', () => {
    expect(battleSetup(newMeta(), 1).remote).toBeUndefined();
    applyRemote({ ...RAMP5, arm: '0-4' });
    expect(battleSetup(newMeta(), 1).remote).toEqual({ ...RAMP5, arm: '0-4' });
  });

  it('reads flags from the table, the built-in value otherwise', () => {
    expect(flag('chapterCards')).toBe(true);
    applyRemote({ id: 'f', set: { 'flags.chapterCards': false } });
    expect(flag('chapterCards')).toBe(false);
    expect(flag('storyIntro')).toBe(true);
  });
});

describe('replays with the remote config', () => {
  it('a battle on five waves re-runs on five waves after the table is gone', () => {
    applyRemote(RAMP5);
    const b = playOut(1764, 1200, strong());
    expect(b.result).toBe('won');
    expect(b.wave).toBe(5);
    const r = takeReplay(b);
    expect(r.setup.remote).toEqual(RAMP5);
    applyRemote(null);
    expect(checkReplay(r)).toBe(true);
    expect(playReplay(r).wave).toBe(5);
    expect(waveCount(1)).toBe(6);
  });

  it('an old replay, from before any table, re-runs on six waves while a table is in effect', () => {
    const b = playOut(1764, 1200, strong());
    expect(b.wave).toBe(6);
    const r = takeReplay(b);
    applyRemote(RAMP5);
    expect(checkReplay(r)).toBe(true);
    expect(playReplay(r).wave).toBe(6);
    expect(activeRemote()).toEqual(RAMP5);
    expect(waveCount(1)).toBe(5);
  });

  it('withRemote puts back the launch overrides even when the replay throws', () => {
    applyRemote(RAMP5);
    expect(() => withRemote(null, () => {
      expect(waveCount(1)).toBe(6);
      throw new Error('desync');
    })).toThrow('desync');
    expect(waveCount(1)).toBe(5);
  });
});
