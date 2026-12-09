// The friends' side of the server on a real temp directory: codes (server/socialStore.mjs) and
// what POST /f does with them (server/friends.mjs), with the save vault stood in.

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADDS, cleanAsk, Friends, MISSES, RENAMES, RESETS } from '../friends.mjs';
import { tagOf } from '../leaderboard.mjs';
import { ALPHABET, cleanCode, MAX_FRIENDS, newCode, SocialStore } from '../socialStore.mjs';
import { towerSave } from './proofRun';

const NOW = Date.UTC(2026, 11, 9, 12);
const DAY = 86_400_000;
const id = (i: number) => i.toString(16).padStart(24, '0');
const token = (i: number) => i.toString(16).padStart(32, '0');

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'social-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** Copies 1..n, each with its endless best `10 * i`; `gone` ones have no copy. */
function world({ gone = new Set<string>() } = {}) {
  let now = NOW;
  const lines: string[] = [];
  const heldAt = (pid: string) => (gone.has(pid) ? null : NOW - DAY);
  const store = new SocialStore(join(dir, 'social'), { heldAt, log: (l: string) => lines.push(l) });
  const vault = {
    copyOf: (pid: string, tok: string) => (tok === token(parseInt(pid, 16)) && !gone.has(pid) ? {} : null),
    heldOf: (pid: string) => JSON.stringify(towerSave(12, (m) => ((m.endless.best = 10 * parseInt(pid, 16)), (m.endless.runs = 1)))),
    heldAt,
  };
  const f = new Friends({ store, vault, now: () => now });
  const ask = (i: number, op: string, more: Record<string, unknown> = {}, ip = '1.2.3.4') =>
    f.answer(JSON.stringify({ op, id: id(i), token: token(i), ...more }), ip) as { status: number; doc?: any };
  return { f, store, ask, lines, at: (t: number) => (now = t) };
}

describe('friend codes', () => {
  it('are 8 characters of Crockford base32, read back whatever the case, dashes, O for 0 or I and L for 1', () => {
    const code = newCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect([...code].every((c) => ALPHABET.includes(c))).toBe(true);
    expect(cleanCode('abcd-efgh')).toBe('ABCDEFGH');
    expect(cleanCode(' o1il 2345 ')).toBe('01112345');
    expect(cleanCode('ABCDEFGU')).toBeNull();
    expect(cleanCode('ABC')).toBeNull();
    expect(cleanCode(7)).toBeNull();
    expect(cleanCode('A'.repeat(21))).toBeNull();
  });

  it('takes only the ops it knows, with their own field', () => {
    const base = { id: id(1), token: token(1) };
    expect(cleanAsk({ ...base, op: 'me' })).toEqual({ ...base, op: 'me' });
    expect(cleanAsk({ ...base, op: 'add', code: 'X' })).toMatchObject({ code: 'X' });
    expect(cleanAsk({ ...base, op: 'add' })).toBeNull();
    expect(cleanAsk({ ...base, op: 'block', tag: 'abcdef' })).toBeNull();
    expect(cleanAsk({ ...base, op: 'remove', tag: 'ABC123' })).toMatchObject({ tag: 'ABC123' });
    expect(cleanAsk({ ...base, op: 'drop' })).toBeNull();
    expect(cleanAsk({ ...base, id: 'x', op: 'me' })).toBeNull();
    expect(cleanAsk(null)).toBeNull();
  });
});

describe('POST /f', () => {
  it('keeps nothing until a player asks for their code, and only for the copy’s own secret', () => {
    const { ask, store } = world();
    expect(ask(1, 'list')).toEqual({ status: 200, doc: { me: null, friends: [] } });
    expect(store.ids()).toEqual([]);
    expect(ask(1, 'me', { token: token(2) }).status).toBe(404);
    expect(ask(1, 'nope').status).toBe(400);
    const me = ask(1, 'me').doc.me;
    expect(me).toMatchObject({ wins: 0, tag: tagOf(id(1)) });
    expect(me.code).toMatch(/^[0-9A-Z]{8}$/);
    expect(me.name).toHaveLength(3);
    expect(store.ids()).toEqual([id(1)]);
    expect(ask(1, 'me').doc.me.code).toBe(me.code);
  });

  it('links both players at once on a code, the newcomer marked fresh on the other side once', () => {
    const { ask } = world();
    const code = ask(2, 'me').doc.me.code as string;
    const added = ask(1, 'add', { code: code.toLowerCase() });
    expect(added.status).toBe(200);
    expect(added.doc.friends).toEqual([expect.objectContaining({ tag: tagOf(id(2)), endless: 20, day: '2026-12-08' })]);
    expect(added.doc.friends[0].fresh).toBeUndefined();
    const theirs = ask(2, 'list').doc.friends;
    expect(theirs).toEqual([expect.objectContaining({ tag: tagOf(id(1)), endless: 10, fresh: true })]);
    expect(ask(2, 'list').doc.friends[0].fresh).toBeUndefined();
    // again: nothing new
    expect(ask(1, 'add', { code }).doc.friends).toHaveLength(1);
    // never the friend's id, token or code
    expect(JSON.stringify(theirs)).not.toContain(id(1));
  });

  it('lists the friends best endless first', () => {
    const { ask } = world();
    for (const i of [2, 5, 3]) ask(1, 'add', { code: ask(i, 'me').doc.me.code });
    expect(ask(1, 'list').doc.friends.map((r: { endless: number }) => r.endless)).toEqual([50, 30, 20]);
  });

  it('refuses one’s own code, and a full list on either side', () => {
    const { ask, store } = world();
    const mine = ask(1, 'me').doc.me.code;
    expect(ask(1, 'add', { code: mine })).toEqual({ status: 409, doc: { why: 'self' } });
    const p = store.get(id(1))!;
    p.friends = Array.from({ length: MAX_FRIENDS }, (_, i) => ({ id: id(100 + i), at: NOW }));
    store.put(p, NOW);
    expect(ask(1, 'add', { code: ask(2, 'me').doc.me.code })).toEqual({ status: 409, doc: { why: 'full' } });
    expect(ask(3, 'add', { code: mine })).toEqual({ status: 409, doc: { why: 'their full' } });
  });

  it('answers a code no one holds, and a block either way, the same: 404', () => {
    const { ask } = world();
    expect(ask(1, 'add', { code: '00000000' }).status).toBe(404);
    expect(ask(1, 'add', { code: 'nope' }).status).toBe(400);
    const code2 = ask(2, 'me').doc.me.code;
    ask(1, 'add', { code: code2 });
    expect(ask(2, 'block', { tag: tagOf(id(1)) }).doc.friends).toEqual([]);
    expect(ask(1, 'list').doc.friends).toEqual([]);
    expect(ask(1, 'add', { code: code2 }).status).toBe(404);
    expect(ask(2, 'add', { code: ask(1, 'me').doc.me.code }).status).toBe(404);
  });

  it('removes on both sides, and a remove of no friend changes nothing', () => {
    const { ask } = world();
    ask(1, 'add', { code: ask(2, 'me').doc.me.code });
    expect(ask(1, 'remove', { tag: 'ABCDEF' }).doc.friends).toHaveLength(1);
    expect(ask(1, 'remove', { tag: tagOf(id(2)) }).doc.friends).toEqual([]);
    expect(ask(2, 'list').doc.friends).toEqual([]);
    // no block: they can add again
    expect(ask(2, 'add', { code: ask(1, 'me').doc.me.code }).doc.friends).toHaveLength(1);
  });

  it('gives a new code that works at once, the old one no more, RESETS a day', () => {
    const { ask, at } = world();
    const old = ask(2, 'me').doc.me.code;
    const fresh = ask(2, 'reset').doc.me.code;
    expect(fresh).not.toBe(old);
    expect(ask(1, 'add', { code: old }).status).toBe(404);
    expect(ask(1, 'add', { code: fresh }).status).toBe(200);
    for (let i = 1; i < RESETS; i++) expect(ask(2, 'reset').status).toBe(200);
    expect(ask(2, 'reset').status).toBe(429);
    at(NOW + DAY);
    expect(ask(2, 'reset').status).toBe(200);
  });

  it('renames RENAMES a day', () => {
    const { ask } = world();
    ask(1, 'me');
    for (let i = 0; i < RENAMES; i++) expect(ask(1, 'rename').doc.me.name).toHaveLength(3);
    expect(ask(1, 'rename').status).toBe(429);
  });

  it('stops guessing: ADDS a day per copy, MISSES a day per address (an IPv6 /64 as one)', () => {
    const { ask } = world();
    for (let i = 0; i < ADDS; i++) expect(ask(1, 'add', { code: '00000000' }).status).toBe(404);
    expect(ask(1, 'add', { code: '00000000' }).status).toBe(429);
    let n = 0;
    for (let i = 10; n < MISSES; i++) {
      for (let k = 0; k < ADDS && n < MISSES; k++, n++) ask(i, 'add', { code: '00000000' }, `2001:db8::${i}`);
    }
    // a fresh copy behind the same /64 is stopped too; another address is not
    expect(ask(99, 'add', { code: '00000000' }, '2001:db8::ffff').status).toBe(429);
    expect(ask(99, 'add', { code: '00000000' }, '2001:db9::1').status).toBe(404);
  });
});

describe('the records over time', () => {
  it('drops a record whose save copy went, with its links on the friends’ side and its code', () => {
    const gone = new Set<string>();
    const { ask, store, lines } = world({ gone });
    const code = ask(2, 'me').doc.me.code;
    ask(1, 'add', { code });
    gone.add(id(2));
    expect(store.prune(NOW)).toBe(1);
    expect(store.ids()).toEqual([id(1)]);
    expect(store.get(id(1))!.friends).toEqual([]);
    expect(store.byCode(code)).toBeNull();
    expect(JSON.parse(readFileSync(join(dir, 'social', 'codes.json'), 'utf8'))).not.toHaveProperty(code);
    expect(lines).toEqual(['collector: dropped 1 social record(s)']);
  });

  it('drops a record no request touched for 14 months, and reads its codes back on a restart', () => {
    const { ask, store } = world();
    const code = ask(1, 'me').doc.me.code;
    expect(store.prune(NOW + 400 * DAY)).toBe(0);
    expect(new SocialStore(join(dir, 'social')).byCode(code)).toBe(id(1));
    expect(store.prune(NOW + 430 * DAY)).toBe(1);
    expect(store.ids()).toEqual([]);
  });
});
