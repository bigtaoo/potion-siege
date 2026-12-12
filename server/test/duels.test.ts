// Friend duels (server/duels.mjs) on a real temp directory, the proof desk stood in: who may send
// and answer, what a friend sees before and after a run is proven, the waits for the sim, wins.

import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { compare, Duels, KEEP_MS, MAX_TO, OPEN_MS, SENDS } from '../duels.mjs';
import { tagOf } from '../leaderboard.mjs';
import { WAIT_MS, type Job } from '../proofDesk.mjs';
import { SocialStore } from '../socialStore.mjs';
import type { Verdict } from '../proofCheck.mjs';

const NOW = Date.UTC(2026, 11, 9, 12);
const WEEK = '2026-12-07';
const id = (i: number) => i.toString(16).padStart(24, '0');
const token = (i: number) => i.toString(16).padStart(32, '0');
const REMOTE = { id: 't1', set: { ramp: [6, 7] } };

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'duels-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** Players 1..n, 1 friends with all; a desk that takes jobs (or answers `refuse`). */
function world(n = 4) {
  let now = NOW;
  let refuse = 0;
  const jobs: { name: string; job: Job }[] = [];
  const store = new SocialStore(join(dir, 'social'));
  const vault = { copyOf: (pid: string, tok: string) => (tok === token(parseInt(pid, 16)) ? {} : null) };
  const froms: (string | undefined)[] = [];
  const desk = { enqueue: (name: string, job: Job, from?: string) => (refuse || (jobs.push({ name, job }), froms.push(from), 202)) };
  const lines: string[] = [];
  const duels = new Duels(join(dir, 'social'), { store, vault, desk, now: () => now, log: (l: string) => lines.push(l) });
  const people = Array.from({ length: n }, (_, i) => store.open(id(i + 1), NOW));
  for (const p of people.slice(1)) {
    people[0].friends.push({ id: p.id, at: NOW });
    p.friends.push({ id: people[0].id, at: NOW });
    store.put(p, NOW);
  }
  store.put(people[0], NOW);
  const call = (i: number, op: string, more: Record<string, unknown> = {}) =>
    duels.answer(JSON.stringify({ op, id: id(i), token: token(i), ...more }), `10.0.0.${i}`) as { status: number; doc?: any };
  const replay = (seed = 77, over: Record<string, unknown> = {}) => ({ version: 3, seed, hash: 5, setup: { remote: REMOTE }, ...over });
  const send = (to: number[], more: Record<string, unknown> = {}) =>
    call(1, 'send', { platform: 'web', week: WEEK, save: '{"runs":3}', replay: replay(), wave: 30, ticks: 900, to: to.map((i) => tagOf(id(i))), ...more });
  const play = (i: number, cid: string, wave: number, ticks: number, more: Record<string, unknown> = {}) =>
    call(i, 'answer', { cid, save: '{"runs":4}', replay: replay(), wave, ticks, ...more });
  const inbox = (i: number) => call(i, 'inbox').doc;
  const settle = (k: number, v: Verdict) => duels.settled(jobs[k].job, v);
  return { duels, store, jobs, froms, lines, call, send, play, inbox, settle, at: (t: number) => (now = t), refuse: (s: number) => (refuse = s) };
}

const ok = (wave: number, ticks: number): Verdict => ({ ok: true, wave, ticks });

describe('who wins', () => {
  it('the deeper run, the longer on the same wave, else a draw', () => {
    expect(compare({ wave: 30, ticks: 1 }, { wave: 29, ticks: 9 })).toBe(1);
    expect(compare({ wave: 30, ticks: 1 }, { wave: 30, ticks: 9 })).toBe(-1);
    expect(compare({ wave: 30, ticks: 9 }, { wave: 30, ticks: 9 })).toBe(0);
  });
});

describe('sending a duel', () => {
  it('queues the run for the desk and shows it to friends only once it holds', () => {
    const w = world();
    const sent = w.send([2, 3]);
    expect(sent.status).toBe(202);
    const cid = sent.doc.cid as string;
    const job = expect.objectContaining({ kind: 'duel', cid, side: id(1) });
    expect(w.jobs).toEqual([{ name: expect.stringMatching(new RegExp(`^${id(1)}-d${cid}`)), job }]);
    expect(w.jobs[0].job.want).toBeUndefined();
    // charged to the sender's address on the desk's per-source limit
    expect(w.froms).toEqual(['10.0.0.1']);
    expect(w.inbox(2).duels).toEqual([]);
    expect(w.inbox(1).duels[0]).toMatchObject({ cid, mine: true, a: { state: 'proving', wave: 30 }, to: [{ state: 'open' }, { state: 'open' }] });
    w.settle(0, ok(31, 950));
    expect(w.inbox(2).duels[0]).toMatchObject({ cid, mine: false, week: WEEK, seed: 77, remote: REMOTE, a: { state: 'ok', wave: 31, ticks: 950 } });
    expect(w.inbox(2).duels[0].to).toHaveLength(1);
    // the friend never reads the challenger's id
    expect(JSON.stringify(w.inbox(2))).not.toContain(id(1));
  });

  it('goes only to friends, 1 to MAX_TO of them, SENDS a day', () => {
    const w = world(8);
    expect(w.send([2, 9]).doc).toEqual({ why: 'not friends' });
    expect(w.send([]).status).toBe(400);
    expect(w.send([2, 3, 4, 5, 6, 7]).status).toBe(400);
    expect(MAX_TO).toBe(5);
    expect(w.send([2], { wave: -1 }).status).toBe(400);
    expect(w.send([2], { replay: { seed: 1, hash: 2 } }).status).toBe(400);
    expect(w.call(1, 'send', { token: token(9) }).status).toBe(404);
    for (let i = 0; i < SENDS; i++) expect(w.send([2]).status).toBe(202);
    expect(w.send([2]).status).toBe(429);
  });

  it('keeps a run the desk cannot take now and tries it again on the hour', () => {
    const w = world();
    w.refuse(503);
    const cid = w.send([2]).doc.cid;
    expect(w.inbox(1).duels[0].a.state).toBe('held');
    expect(readdirSync(join(dir, 'social', 'held'))).toHaveLength(1);
    w.refuse(0);
    w.duels.tick(NOW + 3600_000);
    expect(w.jobs).toHaveLength(1);
    expect(readdirSync(join(dir, 'social', 'held'))).toEqual([]);
    expect(w.inbox(1).duels[0].a.state).toBe('proving');
    expect(w.duels.get(cid)!.a.state).toBe('proving');
  });

  it('keeps a challenger’s run that fails its check from the friends', () => {
    const w = world();
    w.send([2]);
    w.settle(0, { ok: false, why: 'hash' });
    expect(w.inbox(1).duels[0].a.state).toBe('bad');
    expect(w.inbox(2).duels).toEqual([]);
    expect(w.lines[0]).toContain('rejected (hash)');
  });
});

describe('answering a duel', () => {
  it('plays on the duel’s seed and overrides, and counts the win once both runs hold', () => {
    const w = world();
    const cid = w.send([2, 3]).doc.cid;
    w.settle(0, ok(30, 900));
    expect(w.play(2, cid, 31, 100).status).toBe(202);
    expect(w.jobs[1].job).toMatchObject({ kind: 'duel', cid, side: id(2), week: WEEK, want: { seed: 77, remote: REMOTE } });
    expect(w.play(2, cid, 31, 100).doc).toEqual({ why: 'answered' });
    w.settle(1, ok(31, 100));
    expect(w.store.get(id(2))!.wins).toBe(1);
    expect(w.inbox(2).wins).toBe(1);
    expect(w.play(3, cid, 30, 900).status).toBe(202);
    w.settle(2, ok(30, 900));
    // a draw: no one's
    expect(w.store.get(id(1))!.wins).toBe(0);
    expect(w.store.get(id(3))!.wins).toBe(0);
    expect(w.duels.get(cid)!.to.map((s) => s.won)).toEqual([-1, 0]);
    // settled again (a restart's job played twice): counted once
    w.settle(1, ok(31, 100));
    expect(w.store.get(id(2))!.wins).toBe(1);
  });

  it('turns away a stranger, a duel whose run is not proven, another sim, another seed, a late answer', () => {
    const w = world();
    const cid = w.send([2]).doc.cid;
    expect(w.play(3, cid, 1, 1).status).toBe(404);
    expect(w.play(2, 'ffffffffffff', 1, 1).status).toBe(404);
    expect(w.play(2, cid, 1, 1).doc).toEqual({ why: 'not open' });
    w.settle(0, ok(30, 900));
    expect(w.play(2, cid, 1, 1, { replay: { version: 4, seed: 77, hash: 1, setup: {} } }).doc).toEqual({ why: 'version' });
    expect(w.play(2, cid, 1, 1, { replay: { version: 3, seed: 78, hash: 1, setup: {} } }).status).toBe(400);
    w.at(NOW + OPEN_MS + 1);
    expect(w.play(2, cid, 1, 1).doc).toEqual({ why: 'expired' });
    expect(w.inbox(2).duels[0].to[0].state).toBe('expired');
  });

  it('marks an answer that fails its check bad, and gives the challenger no win for it', () => {
    const w = world();
    const cid = w.send([2]).doc.cid;
    w.settle(0, ok(30, 900));
    w.play(2, cid, 99, 1);
    w.settle(1, { ok: false, why: 'seed' });
    expect(w.inbox(1).duels[0].to[0]).toMatchObject({ state: 'bad' });
    expect(w.store.get(id(1))!.wins).toBe(0);
  });
});

describe('waiting for the sim', () => {
  it('holds a run of another sim version, then lets it stand unverified after WAIT_MS', () => {
    const w = world();
    const cid = w.send([2]).doc.cid;
    w.settle(0, { ok: false, why: 'version 4' });
    expect(w.inbox(1).duels[0].a.state).toBe('held');
    expect(w.inbox(2).duels).toEqual([]);
    // an hour on, the desk takes it again (each try its own file name)
    w.duels.tick(NOW + 3600_000);
    expect(w.jobs).toHaveLength(2);
    expect(w.jobs[1].name).not.toBe(w.jobs[0].name);
    w.settle(1, { ok: false, why: 'version 4' });
    w.at(NOW + WAIT_MS + 1);
    w.duels.tick(NOW + WAIT_MS + 1);
    expect(readdirSync(join(dir, 'social', 'held'))).toEqual([]);
    const seen = w.inbox(2).duels[0];
    expect(seen).toMatchObject({ cid, a: { state: 'unverified', wave: 30, ticks: 900 } });
    // the friend's answer stands as well once it has waited; the win counts on the hour
    w.play(2, cid, 40, 1);
    w.at(NOW + 2 * WAIT_MS + 2);
    w.duels.tick(NOW + 2 * WAIT_MS + 2);
    expect(w.store.get(id(2))!.wins).toBe(1);
  });

  it('drops a duel KEEP_MS after it closed', () => {
    const w = world();
    const cid = w.send([2]).doc.cid;
    w.duels.tick(NOW + OPEN_MS + KEEP_MS - 1);
    expect(w.duels.get(cid)).not.toBeNull();
    w.duels.tick(NOW + OPEN_MS + KEEP_MS + 1);
    expect(w.duels.get(cid)).toBeNull();
    expect(w.inbox(1).duels).toEqual([]);
  });
});
