import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RemoteBoot } from '../remote/remoteBoot';
import { parseMeta } from '../sim/metaSchema';
import { applyRemote } from '../sim/remote';
import { askHostClock, forgetHostClock, gameHost, grantInto, type LiveGame } from './gameHost';

afterEach(() => {
  forgetHostClock();
  applyRemote(null);
});

function game(remote: Partial<RemoteBoot> | null = null) {
  const g = { save: parseMeta(null), store: vi.fn(), remote, analytics: { track: vi.fn() } } as unknown as LiveGame;
  return g;
}

describe('the game as the live host', () => {
  it('hands out crystals, shards and known chests into the save', () => {
    const g = game();
    const c = g.save.crystals;
    grantInto(g, { crystals: 30 });
    grantInto(g, { shards: 4 });
    grantInto(g, { chest: 'silver' });
    grantInto(g, { chest: 'nope' });
    grantInto(g, { badge: true });
    expect(g.save.crystals).toBe(c + 30);
    expect(g.save.cards.shards).toBe(4);
    expect(g.save.cards.pending.map((p) => p.id)).toEqual(['silver']);
  });

  it('keeps the record in the save, reads the table and its clock, and saves on each change', () => {
    const at = { at: 5, perfAt: 1 };
    const g = game({ serverClock: () => at, fresh: () => true, table: () => ({ id: 't', set: {}, events: [1] }) as never });
    const h = gameHost(g);
    h.setLive({ v: 1 } as never);
    expect(g.save.live).toEqual({ v: 1 });
    expect(h.live()).toEqual({ v: 1 });
    h.grant({ crystals: 1 });
    expect(g.store).toHaveBeenCalledTimes(2);
    expect(h.table()).toEqual({ events: [1], fresh: true });
    expect(h.clock()).toBe(at);
    expect(h.cleared()).toBe(g.save.cleared);
    expect(h.counters().runs).toBe(g.save.runs);
    h.track('x', { a: 1 });
    expect(g.analytics.track).toHaveBeenCalledWith('x', { a: 1 });
  });

  it('goes by the host clock once asked, and shows the pass unless the table turns it off', async () => {
    const g = game();
    const h = gameHost(g);
    expect(h.clock()).toBeUndefined();
    expect(h.table()).toEqual({ events: undefined, fresh: false });
    const ask = vi.fn(() => Promise.resolve({ at: 9, perfAt: 2 }));
    await askHostClock(ask);
    await askHostClock(ask);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(h.clock()).toEqual({ at: 9, perfAt: 2 });
    expect(h.passOn()).toBe(true);
    applyRemote({ id: 'off', set: { 'flags.pass': false } });
    expect(h.passOn()).toBe(false);
  });

  it("hands on no table's events while the events kill switch is off, and leaves the pass alone", () => {
    const g = game({ serverClock: () => undefined, fresh: () => true, table: () => ({ id: 't', set: {}, events: [1] }) as never });
    const h = gameHost(g);
    applyRemote({ id: 'off', set: { 'flags.events': false } });
    expect(h.table()).toEqual({ events: undefined, fresh: false });
    expect(h.passOn()).toBe(true);
    applyRemote(null);
    expect(h.table()).toEqual({ events: [1], fresh: true });
  });
});
