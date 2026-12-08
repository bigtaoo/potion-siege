// Proofs of record runs from the game's side (proofSend.ts, ServerBoard.prove): kept on the device
// until the server answers, the best three, each run once, and dropped only once the server is done.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { Battle } from '../sim/battle';
import { newMeta } from '../sim/metaSchema';
import { towerSetup } from '../sim/weekTower';
import { KEEP, keepProof, MAX_PROOF, proofOf, proofUrl, readProofs, sendProofs, settled, type Proof } from './proofSend';
import { POST_MS, PROOF_KEY, ServerBoard, type CopyKey, type Shelf } from './serverBoard';

const KEY: CopyKey = { id: 'a'.repeat(24), token: 'b'.repeat(32) };

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A storage stand-in. */
function shelf(): Shelf & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}

/** A tower battle played `ticks` on `seed`. */
function battle(ticks = 30, seed = 7): Battle {
  const b = new Battle(seed, towerSetup(newMeta(), '2026-10-18'));
  while (b.time < ticks) {
    b.step();
    b.drain();
  }
  return b;
}

const proof = (wave: number, seed = wave): Proof => ({ ...proofOf(battle(2, seed), '2026-10-12', '{}'), wave });

describe('proofs on the device', () => {
  it('takes the run as it ended, under its week, with the save after it', () => {
    const b = battle();
    const p = proofOf(b, '2026-10-12', '{"cleared":3}');
    expect([p.wave, p.week, p.save, p.replay.ticks, p.replay.seed]).toEqual([b.wave, '2026-10-12', '{"cleared":3}', b.time, 7]);
  });

  it('keeps the best three, each run once', () => {
    const s = shelf();
    for (const w of [3, 9, 5, 1, 7]) keepProof(s, proof(w));
    expect(readProofs(s).map((p) => p.wave)).toEqual([9, 7, 5]);
    keepProof(s, proof(9)); // the same run again
    expect(readProofs(s)).toHaveLength(KEEP);
  });

  it('keeps no proof the route would refuse as too big, and reads junk as none', () => {
    const s = shelf();
    keepProof(s, { ...proof(4), save: 'x'.repeat(MAX_PROOF) });
    expect(s.map.has(PROOF_KEY)).toBe(false);
    s.setItem(PROOF_KEY, 'not json');
    expect(readProofs(s)).toEqual([]);
    s.setItem(PROOF_KEY, JSON.stringify([{ wave: 'x' }, proof(2)]));
    expect(readProofs(s).map((p) => p.wave)).toEqual([2]);
  });

  it('names the route beside the board and knows which answers are final', () => {
    expect(proofUrl('https://x.example/l')).toBe('https://x.example/p');
    expect([202, 400, 413].every(settled)).toBe(true);
    expect([0, 404, 429, 503].some(settled)).toBe(false);
  });
});

describe('sending proofs', () => {
  it('sends each as the copy and platform, dropping the ones the server is done with', async () => {
    const s = shelf();
    for (const w of [3, 6, 9]) keepProof(s, proof(w));
    const bodies: Record<string, unknown>[] = [];
    const answers = [202, 404, 400];
    await sendProofs(s, '/p', KEY, 'web', async (url, body) => (bodies.push({ url, ...JSON.parse(body) }), answers.shift() ?? 0));
    const each = ['/p', KEY.id, KEY.token, 'web', '2026-10-12'];
    expect(bodies.map((b) => [b.url, b.id, b.token, b.platform, b.week])).toEqual([each, each, each]);
    expect(readProofs(s).map((p) => p.wave)).toEqual([6]); // no copy there yet: tried again later
  });

  it('stops at the first offline, busy or down answer', async () => {
    for (const status of [0, 429, 503]) {
      const s = shelf();
      for (const w of [3, 6]) keepProof(s, proof(w));
      let sent = 0;
      await sendProofs(s, '/p', KEY, '', async () => (sent++, status));
      expect([sent, readProofs(s).length]).toEqual([1, 2]);
    }
  });

  it('keeps a proof kept while another was on its way', async () => {
    const s = shelf();
    keepProof(s, proof(3));
    await sendProofs(s, '/p', KEY, '', async () => (keepProof(s, proof(8)), 202));
    expect(readProofs(s).map((p) => p.wave)).toEqual([8]);
  });

  it('sends with fetch by default, offline as a status of 0', async () => {
    const s = shelf();
    keepProof(s, proof(3));
    const fetch = vi.fn(async () => ({ status: 202 }));
    vi.stubGlobal('fetch', fetch);
    await sendProofs(s, '/p', KEY);
    expect([fetch.mock.calls.length, readProofs(s).length]).toEqual([1, 0]);
    keepProof(s, proof(3));
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('offline')));
    await sendProofs(s, '/p', KEY);
    expect(readProofs(s)).toHaveLength(1);
  });
});

/** A server board over stand-ins, its timers run by hand. */
function board(s: Shelf | null, key: CopyKey | null = KEY) {
  const sent: string[] = [];
  const waiting: [() => void, number][] = [];
  const copies = { key, copyKey: () => copies.key, flush: () => {} };
  const b = new ServerBoard('/l', copies, {
    post: () => {},
    later: (fn, ms) => waiting.push([fn, ms]),
    shelf: s,
    send: async (url, body) => (sent.push(`${url} ${(JSON.parse(body) as { week: string }).week}`), 202),
  });
  const run = () => waiting.splice(0).forEach(([fn]) => fn());
  return { b, sent, waiting, run, copies };
}

describe('ServerBoard.prove', () => {
  it('keeps the run, then sends it a moment later', async () => {
    const s = shelf();
    const { b, sent, waiting, run } = board(s);
    b.prove(battle(), '2026-10-12', '{}');
    await vi.waitFor(() => expect(waiting.map(([, ms]) => ms)).toEqual([POST_MS]));
    expect(readProofs(s)).toHaveLength(1);
    run();
    await vi.waitFor(() => expect(s.map.has(PROOF_KEY)).toBe(false));
    expect(sent).toEqual(['/p 2026-10-12']);
  });

  it('skips a run that went on before the proof was taken', async () => {
    const s = shelf();
    const { b, waiting } = board(s);
    const run = battle();
    b.prove(run, '2026-10-12', '{}');
    run.step(); // a revive played on
    await vi.waitFor(() => expect(waiting).toHaveLength(1));
    expect(readProofs(s)).toEqual([]);
  });

  it('sends proofs left from an earlier visit, once the device has a copy', async () => {
    const s = shelf();
    keepProof(s, proof(5));
    const first = board(s, null);
    expect(first.waiting.map(([, ms]) => ms)).toEqual([POST_MS]);
    first.run();
    await new Promise((r) => setTimeout(r, 10));
    expect([first.sent, readProofs(s).length]).toEqual([[], 1]); // no copy yet: they wait
    const next = board(s);
    next.run();
    await vi.waitFor(() => expect(readProofs(s)).toEqual([]));
    expect(next.sent).toEqual(['/p 2026-10-12']);
  });

  it('sends one round at a time', async () => {
    const s = shelf();
    keepProof(s, proof(5));
    const { b, sent, waiting, run } = board(s);
    b.prove(battle(), '2026-10-12', '{}');
    await vi.waitFor(() => expect(waiting).toHaveLength(2));
    run();
    await vi.waitFor(() => expect(readProofs(s)).toEqual([]));
    expect(sent).toHaveLength(2);
  });

  it('does nothing without storage, and never waits on an empty shelf', () => {
    const { b, waiting } = board(null);
    b.prove(battle(), '2026-10-12', '{}');
    expect(waiting).toEqual([]);
    expect(board(shelf()).waiting).toEqual([]);
  });

  it('reads the page storage by default, and none where it throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => new ServerBoard('/l', { copyKey: () => null, flush: () => {} }, { later: () => 0 })).not.toThrow();
  });
});
