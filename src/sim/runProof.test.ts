import { describe, expect, it } from 'vitest';
import { towerRun, towerSave } from '../../server/test/proofRun';
import { proveRun, sameJson } from './runProof';
import { REPLAY_VERSION } from './replay';

describe('sameJson', () => {
  it('compares values with keys in any order, undefined keys left out', () => {
    expect(sameJson({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(sameJson({ a: 1, x: undefined }, { a: 1 })).toBe(true);
    expect(sameJson({ a: 1 }, { a: 2 })).toBe(false);
    expect(sameJson([1, 2], [1])).toBe(false);
    expect(sameJson([1], { 0: 1 })).toBe(false);
    expect(sameJson(null, {})).toBe(false);
  });
});

describe('proveRun', () => {
  const run = towerRun();

  it('proves the wave a real tower run reached', () => {
    expect(run.wave).toBeGreaterThan(0);
    expect(proveRun(run.save, run.replay, run.week)).toEqual({ ok: true, wave: run.wave, ticks: run.replay.ticks });
  });

  it('proves a run from the save as it was before the run (booking moves nothing in the setup)', () => {
    expect(proveRun(JSON.stringify(towerSave()), run.replay, run.week).ok).toBe(true);
  });

  it('turns down a replay set up stronger than the save', () => {
    const replay = { ...run.replay, setup: { ...run.replay.setup, wallHp: run.replay.setup.wallHp * 10 } };
    expect(proveRun(run.save, replay, run.week)).toEqual({ ok: false, why: 'setup' });
  });

  it('turns down a run under another week rule or another save', () => {
    expect(proveRun(run.save, run.replay, '2026-10-26')).toEqual({ ok: false, why: 'setup' });
    const stronger = towerSave(12, (m) => (m.workshop.wall = 9));
    expect(proveRun(JSON.stringify(stronger), run.replay, run.week)).toEqual({ ok: false, why: 'setup' });
  });

  it('turns down a replay whose hash or ticks were changed', () => {
    expect(proveRun(run.save, { ...run.replay, hash: run.replay.hash + 1 }, run.week)).toEqual({ ok: false, why: 'hash' });
    const longer = { ...run.replay, ticks: run.replay.ticks + 600 };
    expect(proveRun(run.save, longer, run.week).ok).toBe(false);
  });

  it('turns down a replay whose commands were changed', () => {
    expect(run.replay.commands.length).toBeGreaterThan(2);
    expect(proveRun(run.save, { ...run.replay, commands: run.replay.commands.slice(2) }, run.week).ok).toBe(false);
  });

  it('proves a duel answer on the duel’s seed and overrides, whatever save it was played with', () => {
    const answer = towerRun({ seed: 41, meta: towerSave(14) });
    expect(proveRun(answer.save, answer.replay, answer.week, { seed: 41, remote: null })).toMatchObject({ ok: true, wave: answer.wave });
    expect(proveRun(answer.save, answer.replay, answer.week, { seed: 42, remote: null })).toEqual({ ok: false, why: 'seed' });
    expect(proveRun(answer.save, answer.replay, answer.week, { seed: 41, remote: { id: 't', set: {} } })).toEqual({ ok: false, why: 'remote' });
  });

  it('turns down an old version and a malformed replay', () => {
    expect(proveRun(run.save, { ...run.replay, version: REPLAY_VERSION - 1 }, run.week)).toEqual({ ok: false, why: `version ${REPLAY_VERSION - 1}` });
    expect(proveRun(run.save, null, run.week)).toEqual({ ok: false, why: 'shape' });
    expect(proveRun(run.save, { ...run.replay, ticks: 700_000 }, run.week)).toEqual({ ok: false, why: 'shape' });
    expect(proveRun(run.save, { ...run.replay, commands: [{ tick: 5, type: 'a' }, { tick: 3, type: 'b' }] }, run.week).ok).toBe(false);
    expect(proveRun(run.save, { ...run.replay, commands: [{ tick: 1 }] }, run.week)).toEqual({ ok: false, why: 'shape' });
    expect(proveRun(run.save, { ...run.replay, seed: 1.5 }, run.week)).toEqual({ ok: false, why: 'shape' });
  });
});
