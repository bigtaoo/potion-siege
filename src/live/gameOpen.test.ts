// The live panels opened from the home screen: the events panel's 开始 plays the event and its end
// shows the card; the pass panel gets the shop's price and buy only where the host sells.

import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../app';

const host = { id: 'host' };
const m = vi.hoisted(() => ({
  showEvents: vi.fn((h: unknown, close: () => void) => ({ h, close })),
  showPass: vi.fn((h: unknown, close: () => void) => ({ h, close })),
  playEvent: vi.fn(),
  eventEnd: vi.fn(),
  priceOf: vi.fn(() => '€1'),
  buyItem: vi.fn(async () => true),
  on: { iap: true },
}));
vi.mock('./gameHost', () => ({ readyHost: async () => host }));
vi.mock('./open', () => ({ showEvents: m.showEvents, showPass: m.showPass }));
vi.mock('./eventPlay', () => ({ playEvent: m.playEvent, eventEnd: m.eventEnd }));
vi.mock('../shop/entry', () => ({ priceOf: m.priceOf, buyItem: m.buyItem }));
vi.mock('../sim/killSwitch', () => ({ isOn: (s: 'iap') => m.on[s] }));

const { gameEvents, gamePass } = await import('./gameOpen');

const game = (payments: boolean) => ({ platform: { payments } }) as unknown as Game;
type Shown = { h: Record<string, (...a: unknown[]) => unknown>; close: () => void };

describe('the live panels from the home screen', () => {
  it('opens the events panel on the ready host; 开始 plays the event, and its end shows the card', async () => {
    const g = game(false);
    const p = (await gameEvents(g)) as unknown as Shown;
    expect(p.h).toMatchObject(host);
    p.close();
    const e = { id: 'ev' };
    p.h.play(e);
    expect(m.playEvent).toHaveBeenCalledWith(g, host, e, expect.any(Function));
    const paid = m.playEvent.mock.calls[0][3] as (b: unknown, coins: number) => void;
    paid({ wave: 3 }, 12);
    expect(m.eventEnd).toHaveBeenCalledWith(g, e, { wave: 3 }, 12);
  });

  it('opens the bare pass panel where the host does not sell, or the iap switch is off', async () => {
    const close = vi.fn();
    expect(((await gamePass(game(false), close)) as unknown as Shown).h).toBe(host);
    m.on.iap = false;
    expect(((await gamePass(game(true))) as unknown as Shown).h).toBe(host);
    m.on.iap = true;
    const p = (await gamePass(game(false))) as unknown as Shown;
    p.close();
  });

  it('gives the pass panel the shop chunk’s price and buy where the host sells', async () => {
    const g = game(true);
    const p = (await gamePass(g)) as unknown as Shown;
    expect(await p.h.passPrice()).toBe('€1');
    expect(await p.h.buyPass()).toBe(true);
    expect(m.priceOf).toHaveBeenCalledWith(g, 'pass');
    expect(m.buyItem).toHaveBeenCalledWith(g, 'pass');
  });
});
