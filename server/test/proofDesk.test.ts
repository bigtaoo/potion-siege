// The proof desk (server/proofDesk.mjs) on a real temp directory, with the check injected: what
// POST /p takes, the queue on disk, the book of proven scores, and what each verdict does.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanProof, MAX_QUEUE, PER_ID, PER_SOURCE, ProofBook, ProofDesk, WAIT_MS } from '../proofDesk.mjs';
import type { Verdict } from '../proofCheck.mjs';

const ID = 'a'.repeat(24);
const TOKEN = 'b'.repeat(32);
const NOW = Date.UTC(2026, 9, 18, 12);
const WEEK = '2026-10-12';
const id = (i: number) => i.toString(16).padStart(24, '0');

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'proofs-'));
  mkdirSync(join(dir, 'boards'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** A proof body, `seed` making it another one. */
function body(over: Record<string, unknown> = {}, seed = 7): Record<string, unknown> {
  return { id: ID, token: TOKEN, platform: 'web', week: WEEK, save: '{"runs":3}', replay: { seed, hash: -12345, ticks: 9 }, ...over };
}
const text = (over: Record<string, unknown> = {}, seed = 7) => JSON.stringify(body(over, seed));

/** A desk whose check answers from `answer` (each call waits for the test to settle it when `hold`). */
function desk({ answer = (): Verdict => ({ ok: true, wave: 40, ticks: 900 }), hold = false, now = NOW } = {}) {
  const posts: string[] = [];
  const lines: string[] = [];
  const book = new ProofBook(join(dir, 'boards'), () => {});
  const waiting: (() => void)[] = [];
  const check = () => (hold ? new Promise<void>((r) => waiting.push(r)) : Promise.resolve()).then(answer);
  const d = new ProofDesk(join(dir, 'proofs'), {
    book,
    boards: { post: (pid: string, save: string) => (posts.push(`${pid} ${save}`), 'posted') },
    vault: { copyOf: (pid: string, token: string) => (token === TOKEN ? { pid } : null), heldOf: (pid: string) => (pid === ID ? '{"held":1}' : null) },
    check,
    log: (l: string) => lines.push(l),
    now: () => now,
  });
  return { d, book, posts, lines, release: () => waiting.splice(0).forEach((r) => r()) };
}

/** Waits until the desk is idle with its last check wound up (its finally run too). */
async function quiet(d: ProofDesk): Promise<void> {
  await d.idle;
  await new Promise((r) => setTimeout(r, 0));
  await d.idle;
}

describe('what POST /p takes', () => {
  it('takes a copy, the week the run was climbed in, its save and its replay', () => {
    expect(cleanProof(body(), NOW)).toMatchObject({ id: ID, token: TOKEN, platform: 'web', week: WEEK, key: 'ffffcfc77' });
  });

  it('turns down a week that is no Monday, not a date, or after the server’s', () => {
    expect(cleanProof(body({ week: '2026-10-13' }), NOW)).toBeNull();
    expect(cleanProof(body({ week: '2026-13-40' }), NOW)).toBeNull();
    expect(cleanProof(body({ week: 7 }), NOW)).toBeNull();
    // Sunday noon: Monday's week is a day ahead, so in; the one after is not
    expect(cleanProof(body({ week: '2026-10-19' }), NOW)).not.toBeNull();
    expect(cleanProof(body({ week: '2026-10-26' }), NOW)).toBeNull();
    expect(cleanProof(body({ week: '2026-01-05' }), NOW)).not.toBeNull();
  });

  it('turns down a save that is no JSON object, a replay without seed or hash, a bad copy', () => {
    expect(cleanProof(body({ save: '[1]' }), NOW)).toBeNull();
    expect(cleanProof(body({ save: '{' }), NOW)).toBeNull();
    expect(cleanProof(body({ save: 'x'.repeat(300_000) }), NOW)).toBeNull();
    expect(cleanProof(body({ save: {} }), NOW)).toBeNull();
    expect(cleanProof(body({ replay: [] }), NOW)).toBeNull();
    expect(cleanProof(body({ replay: { seed: 1.5, hash: 1 } }), NOW)).toBeNull();
    expect(cleanProof(body({ replay: { seed: 1 } }), NOW)).toBeNull();
    expect(cleanProof(body({ id: 'x' }), NOW)).toBeNull();
    expect(cleanProof('nope', NOW)).toBeNull();
  });
});

describe('the proof desk', () => {
  it('books a proof that holds and posts the copy again', async () => {
    const { d, book, posts, lines } = desk();
    expect(d.take(text())).toBe(202);
    await d.idle;
    expect(book.proven(ID, 'endless', '')).toBe(40);
    expect(book.proven(ID, 'weekly', WEEK)).toBe(40);
    expect(book.proven(ID, 'weekly', '2026-10-19')).toBe(0);
    expect(posts).toEqual([`${ID} {"held":1}`]);
    expect(lines.some((l) => l.includes('holds: wave 40'))).toBe(true);
    expect(readdirSync(join(dir, 'proofs'))).toEqual([]);
    // the same proof sent again is not played again
    expect(d.take(text())).toBe(202);
    await d.idle;
    expect(posts).toHaveLength(1);
  });

  it('logs a proof that does not hold, books nothing, and still posts the copy again', async () => {
    const { d, book, posts, lines } = desk({ answer: () => ({ ok: false, why: 'hash' }) });
    d.take(text());
    await d.idle;
    expect(book.proven(ID, 'endless', '')).toBe(0);
    expect(posts).toHaveLength(1);
    expect(lines.some((l) => l.includes('rejected (hash)'))).toBe(true);
    const log = readFileSync(join(dir, 'proofs', 'rejected.ndjson'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(log).toEqual([{ at: NOW, id: ID, platform: 'web', week: WEEK, why: 'hash', seed: 7, hash: -12345, ticks: 9 }]);
  });

  it('takes a check that throws as a proof that does not hold', async () => {
    const { d, lines } = desk({
      answer: () => {
        throw new Error('boom');
      },
    });
    d.take(text());
    await d.idle;
    expect(lines.some((l) => l.includes('rejected (check failed: Error: boom)'))).toBe(true);
  });

  it('answers 400, 404 and keeps a proof for a copy it has none of out', () => {
    const { d } = desk();
    expect(d.take('{')).toBe(400);
    expect(d.take(text({ week: 'x' }))).toBe(400);
    expect(d.take(text({ token: 'c'.repeat(32) }))).toBe(404);
  });

  it(`keeps ${PER_ID} proofs waiting for a copy and ${MAX_QUEUE} in all`, () => {
    const { d } = desk({ hold: true });
    for (let i = 0; i < PER_ID; i++) expect(d.take(text({}, i))).toBe(202);
    expect(d.take(text({}, 99))).toBe(429);
    for (let i = 0; d.queue.length < MAX_QUEUE; i++) expect(d.take(text({ id: id(i) }))).toBe(202);
    expect(d.take(text({ id: id(9999) }))).toBe(503);
    expect(readdirSync(join(dir, 'proofs'))).toHaveLength(MAX_QUEUE);
  });

  it('plays the proofs one at a time, in the order they came', async () => {
    const order: number[] = [];
    let playing = 0;
    let most = 0;
    const { d } = desk();
    d.check = async (job) => {
      most = Math.max(most, ++playing);
      order.push((job.replay as { seed: number }).seed);
      await new Promise((r) => setTimeout(r, 5));
      playing--;
      return { ok: true, wave: 1, ticks: 0 };
    };
    for (const s of [3, 1, 2]) d.take(text({}, s));
    await d.idle;
    expect(order).toEqual([3, 1, 2]);
    expect(most).toBe(1);
  });

  it('keeps the proofs waiting while the checks are down, and turns new ones away', async () => {
    const { d, book, posts, lines } = desk({ answer: () => ({ down: 'no sim at x' }) });
    expect(d.take(text())).toBe(202);
    await d.idle;
    expect(d.down).toBe('no sim at x');
    expect(lines.some((l) => l.includes('cannot be checked: no sim at x'))).toBe(true);
    expect(d.queue).toHaveLength(1);
    expect(readdirSync(join(dir, 'proofs'))).toHaveLength(1);
    expect(book.proven(ID, 'endless', '')).toBe(0);
    expect(posts).toEqual([]);
    expect(d.take(text({}, 8))).toBe(503);
  });

  it('tries the checks again on the hourly tick, so a missing sim that comes back needs no restart', async () => {
    let down = true;
    const { d, book, posts, lines } = desk({ answer: () => (down ? { down: 'no sim at x' } : { ok: true, wave: 40, ticks: 900 }) });
    d.take(text());
    await quiet(d);
    expect(d.down).toBe('no sim at x');
    // still missing an hour later: one more try, down again, the proof still waiting
    d.tick(NOW + 3_600_000);
    await quiet(d);
    expect(d.down).toBe('no sim at x');
    expect(d.queue).toHaveLength(1);
    down = false;
    d.tick(NOW + 7_200_000);
    await quiet(d);
    expect(d.down).toBeNull();
    expect(book.proven(ID, 'endless', '')).toBe(40);
    expect(posts).toEqual([`${ID} {"held":1}`]);
    expect(readdirSync(join(dir, 'proofs'))).toEqual([]);
    expect(lines.some((l) => l.includes('trying the proofs again'))).toBe(true);
    expect(d.take(text({}, 8))).toBe(202);
  });

  it('keeps a proof on disk until its verdict is booked: a book that cannot write holds the queue', async () => {
    const { d, book } = desk();
    const write = book.write.bind(book);
    book.write = () => {
      throw new Error('disk full');
    };
    d.take(text());
    await quiet(d);
    expect(d.down).toContain('disk full');
    expect(d.queue).toHaveLength(1);
    expect(readdirSync(join(dir, 'proofs')).filter((f) => f.endsWith('.json'))).toHaveLength(1);
    book.write = write;
    d.tick(NOW + 3_600_000);
    await quiet(d);
    expect(d.down).toBeNull();
    expect(new ProofBook(join(dir, 'boards'), () => {}).proven(ID, 'endless', '')).toBe(40);
    expect(readdirSync(join(dir, 'proofs')).filter((f) => f.endsWith('.json'))).toEqual([]);
  });

  it('drops on the hourly tick the proofs that waited past WAIT_MS', async () => {
    const { d } = desk({ answer: () => ({ down: 'x' }) });
    d.take(text());
    await quiet(d);
    d.tick(NOW + WAIT_MS + 1);
    await quiet(d);
    expect(d.queue).toEqual([]);
    expect(readdirSync(join(dir, 'proofs'))).toEqual([]);
  });

  it(`keeps ${PER_SOURCE} proofs waiting from one address (an IPv6 /64 counted as one)`, () => {
    const { d } = desk({ hold: true });
    for (let i = 0; i < PER_SOURCE; i++) expect(d.take(text({ id: id(i) }), `2001:db8:1:2::${i + 1}`)).toBe(202);
    expect(d.take(text({ id: id(50) }), '2001:db8:1:2:ffff::9')).toBe(429);
    expect(d.take(text({ id: id(51) }), '2001:db8:1:3::1')).toBe(202);
    expect(d.take(text({ id: id(52) }), '203.0.113.5')).toBe(202);
    // the address is counted in memory, never written with the proof
    const files = readdirSync(join(dir, 'proofs')).map((f) => readFileSync(join(dir, 'proofs', f), 'utf8'));
    expect(files.some((f) => f.includes('2001:db8') || f.includes('203.0.113'))).toBe(false);
  });

  it('hands the check the remote overrides the collector serves', async () => {
    const { d } = desk();
    const seen: unknown[] = [];
    d.served = () => [{ id: 'live', set: {} }, null];
    d.check = async (job) => (seen.push(job.served), { ok: true, wave: 1, ticks: 0 });
    d.take(text());
    await d.idle;
    expect(seen).toEqual([[{ id: 'live', set: {} }, null]]);
  });

  it('plays after a restart the proofs left waiting, and drops the stale and the broken', async () => {
    const first = desk({ answer: () => ({ down: 'x' }) });
    first.d.take(text());
    await first.d.idle;
    const proofs = join(dir, 'proofs');
    writeFileSync(join(proofs, `${id(1)}-old.json`), JSON.stringify({ ...body({ id: id(1) }), at: NOW - WAIT_MS - 1 }));
    writeFileSync(join(proofs, `${id(2)}-half.json`), '{"id":');
    const again = desk();
    expect(again.d.queue).toHaveLength(1);
    await again.d.idle;
    expect(again.book.proven(ID, 'endless', '')).toBe(40);
    expect(readdirSync(proofs)).toEqual([]);
    // a restart remembers what it took, so the same proof is not queued twice
    expect(again.d.seen.size).toBe(1);
  });

  it('hands a duel run’s verdict to the duels, never to the book or the boards', async () => {
    const { d, book, posts } = desk();
    const settled: string[] = [];
    d.duels = { settled: (job, v) => settled.push(`${job.cid} ${'ok' in v && v.ok ? v.ticks : '-'}`) };
    const job = { id: ID, platform: 'web', week: WEEK, save: '{}', replay: { seed: 1, hash: 2 }, at: NOW, kind: 'duel' as const, cid: 'c1', side: ID };
    expect(d.enqueue(`${ID}-dc1.json`, job)).toBe(202);
    expect(d.enqueue(`${ID}-dc1.json`, job)).toBe(202);
    await d.idle;
    expect(settled).toEqual(['c1 900']);
    expect(posts).toEqual([]);
    expect(book.proven(ID, 'endless', '')).toBe(0);
  });
});

describe('the book of proven scores', () => {
  it('keeps the best endless wave and the latest week’s best, on disk', () => {
    const book = new ProofBook(join(dir, 'boards'), () => {});
    expect(book.fresh).toBe(true);
    book.record(ID, WEEK, 30, NOW);
    book.record(ID, WEEK, 20, NOW);
    expect(book.proven(ID, 'weekly', WEEK)).toBe(30);
    book.record(ID, '2026-10-19', 10, NOW);
    book.record(ID, WEEK, 50, NOW);
    expect(book.proven(ID, 'endless', '')).toBe(50);
    expect(book.proven(ID, 'weekly', '2026-10-19')).toBe(10);
    expect(book.proven(ID, 'weekly', WEEK)).toBe(0);
    expect(book.proven(ID, 'stars', '')).toBe(0);
    expect(book.proven(id(5), 'endless', '')).toBe(0);
    const read = new ProofBook(join(dir, 'boards'), () => {});
    expect(read.fresh).toBe(false);
    expect(read.proven(ID, 'endless', '')).toBe(50);
  });

  it('stands the entries already on the boards as proven when proofs begin', () => {
    const lines: string[] = [];
    const book = new ProofBook(join(dir, 'boards'), (l) => lines.push(l));
    const e = (eid: string, score: number, day?: string) => ({ id: eid, score, reached: NOW, at: NOW, ...(day ? { day } : {}) });
    book.seed({ endless: [e(ID, 120)], weekly: [e(ID, 40, '2026-10-05'), e(ID, 60, WEEK), e(id(3), 9, WEEK)], stars: [], daily_challenge: [] }, NOW);
    expect(book.fresh).toBe(false);
    expect(book.proven(ID, 'endless', '')).toBe(120);
    expect(book.proven(ID, 'weekly', WEEK)).toBe(60);
    expect(book.proven(id(3), 'weekly', WEEK)).toBe(9);
    expect(lines[0]).toContain('2 copies on the boards stand as proven');
  });

  it('drops a copy not proven for 14 months', () => {
    const book = new ProofBook(join(dir, 'boards'), () => {});
    book.record(ID, WEEK, 30, NOW);
    book.record(id(1), WEEK, 30, NOW + 400 * 86_400_000);
    expect(book.prune(NOW + 450 * 86_400_000)).toBe(1);
    expect(book.prune(NOW + 450 * 86_400_000)).toBe(0);
    expect(new ProofBook(join(dir, 'boards'), () => {}).proven(ID, 'endless', '')).toBe(0);
  });

  it('reads a book that is no object as empty', () => {
    const book = new ProofBook(join(dir, 'boards'), () => {});
    book.write();
    writeFileSync(join(dir, 'boards', 'proofs.json'), '[1]');
    expect(new ProofBook(join(dir, 'boards'), () => {}).book).toEqual({});
  });
});
