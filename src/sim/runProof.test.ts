import { describe, expect, it } from 'vitest';
import { towerRun, towerRunUnder as runUnder, towerSave } from '../../server/test/proofRun';
import type { RemoteTable } from '../../server/remoteKeys.mjs';
import { servedSets } from '../../server/remoteConfig.mjs';
import { proveRun, sameJson, servedRemote } from './runProof';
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

describe('proveRun: a board run’s remote overrides', () => {
  const easy: RemoteTable = { id: 'easy', set: { 'endless.hpScale': 0.25 } };
  const served: RemoteTable = { id: 'live', set: { 'meta.reward.perWave': 3 }, buckets: { '0-4': { 'endless.hpScale': 1.2 } } };

  it('turns down a replay with a forged endless.hpScale 0.25 the server never served', () => {
    const forged = runUnder({ id: 'easy', set: { 'endless.hpScale': 0.25 } });
    expect(forged.replay.setup.remote).toBeTruthy();
    expect(proveRun(forged.save, forged.replay, forged.week)).toEqual({ ok: false, why: 'remote' });
    expect(proveRun(forged.save, forged.replay, forged.week, null, servedSets([served, null]))).toEqual({ ok: false, why: 'remote' });
    // the same set under the served table's id is still not what that table sets
    const renamed = runUnder({ id: 'live', set: { 'endless.hpScale': 0.25 } });
    expect(proveRun(renamed.save, renamed.replay, renamed.week, null, servedSets([served]))).toEqual({ ok: false, why: 'remote' });
    // what the server serves proves it
    expect(proveRun(forged.save, forged.replay, forged.week, null, servedSets([easy]))).toMatchObject({ ok: true, wave: forged.wave });
  });

  it('proves a run on a served table, a bucket’s arm of it, or the table served before', () => {
    const own = runUnder({ id: 'live', set: { 'meta.reward.perWave': 3 } });
    expect(proveRun(own.save, own.replay, own.week, null, servedSets([served]))).toMatchObject({ ok: true, wave: own.wave });
    expect(proveRun(own.save, own.replay, own.week, null, servedSets([null, served]))).toMatchObject({ ok: true });
    const arm = runUnder({ id: 'live', set: { 'meta.reward.perWave': 3, 'endless.hpScale': 1.2 }, arm: '0-4' });
    expect(proveRun(arm.save, arm.replay, arm.week, null, servedSets([served]))).toMatchObject({ ok: true, wave: arm.wave });
  });

  it('proves a run with no overrides whatever is served', () => {
    const run = towerRun();
    expect(run.replay.setup.remote).toBeUndefined();
    expect(proveRun(run.save, run.replay, run.week, null, servedSets([served]))).toMatchObject({ ok: true });
  });

  it('servedRemote: an arm the table does not hold, or a set that mixes two buckets, is not served', () => {
    const sets = servedSets([served, null]);
    expect(servedRemote(null, [])).toBe(true);
    expect(servedRemote(undefined, [])).toBe(true);
    expect(servedRemote({ id: 'live', set: { 'meta.reward.perWave': 3 } }, sets)).toBe(true);
    expect(servedRemote({ set: { 'meta.reward.perWave': 3 }, id: 'live' }, sets)).toBe(true);
    expect(servedRemote({ id: 'live', set: { 'meta.reward.perWave': 3 }, arm: '0-4' }, sets)).toBe(false);
    expect(servedRemote({ id: 'live', set: { 'meta.reward.perWave': 3, 'endless.hpScale': 1.2 }, arm: '5-9' }, sets)).toBe(false);
    expect(servedRemote({ id: 'live', set: {} }, sets)).toBe(false);
    expect(servedRemote('live', sets)).toBe(false);
  });
});
