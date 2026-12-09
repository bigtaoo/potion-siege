// A proof played for real (server/proofCheck.mjs): the sim bundle built as the deploy builds it
// (scripts/buildRunCheck.mjs), in a worker thread, on a run the bot climbed.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkRun, simPath } from '../proofCheck.mjs';
import { towerRun } from './proofRun';
import { buildSim } from './simBundle';

let dir = '';
let sim = '';
const run = towerRun();

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'runcheck-'));
  sim = buildSim(dir);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('a proof played in a worker', () => {
  it('proves the wave of a real run', async () => {
    expect(await checkRun(run, { sim })).toEqual({ ok: true, wave: run.wave, ticks: run.replay.ticks });
  });

  it('holds a duel run to the duel’s seed', async () => {
    expect(await checkRun({ ...run, want: { seed: run.replay.seed, remote: null } }, { sim })).toMatchObject({ ok: true });
    expect(await checkRun({ ...run, want: { seed: run.replay.seed + 1, remote: null } }, { sim })).toEqual({ ok: false, why: 'seed' });
  });

  it('says why a tampered run proves nothing', async () => {
    expect(await checkRun({ ...run, replay: { ...run.replay, hash: run.replay.hash ^ 1 } }, { sim })).toEqual({ ok: false, why: 'hash' });
    const strong = { ...run.replay, setup: { ...run.replay.setup, wallHp: 1e9 } };
    expect(await checkRun({ ...run, replay: strong }, { sim })).toEqual({ ok: false, why: 'setup' });
  });

  it('cuts a check off past its time', async () => {
    expect(await checkRun(run, { sim, ms: 1 })).toEqual({ ok: false, why: 'out of time' });
  });

  it('says the checks are down without a sim bundle', async () => {
    const v = await checkRun(run, { sim: join(dir, 'none.mjs') });
    expect(v).toHaveProperty('down');
    expect((v as { down: string }).down).toContain('no sim at');
  });

  it('finds the bundle beside the collector unless the environment names one', () => {
    const was = process.env.COLLECTOR_RUN_CHECK;
    delete process.env.COLLECTOR_RUN_CHECK;
    expect(simPath().replace(/\\/g, '/')).toMatch(/server\/runCheck\.mjs$/);
    process.env.COLLECTOR_RUN_CHECK = sim;
    expect(simPath()).toBe(sim);
    if (was === undefined) delete process.env.COLLECTOR_RUN_CHECK;
    else process.env.COLLECTOR_RUN_CHECK = was;
  });
});
