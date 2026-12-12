// A home screen whose card chests' chunk (chestFlow.ts) does not load: the frame loop asks for it
// again only after a wait of seconds (core/lazyChunk.ts), not every frame, and a tap that needs it
// shows the failure note instead of doing nothing.
import '../view/layout/measure';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CHUNK_BACKOFF_MS, chunkClock, onChunkFail } from '../core/lazyChunk';
import { queueChest } from '../sim/cardSave';
import { gameDay } from '../sim/daily';
import { home } from './homeScreen';
import { englishPage, flush, veteran, world } from './testWorld';

let fetched = 0;
vi.mock('./chestFlow', () => {
  fetched++;
  throw new Error('blocked');
});

let now = 1_000_000;
beforeAll(async () => {
  await englishPage();
  chunkClock(() => now);
});
afterAll(() => {
  chunkClock(() => Date.now());
  onChunkFail(() => {});
});

describe("a home whose chests' chunk does not load", () => {
  it('asks again seconds apart, not every frame, and a tap says it did not load', async () => {
    const notes: unknown[] = [];
    onChunkFail((e) => notes.push(e));
    const m = veteran();
    m.daily.lastClaim = gameDay(m, new Date());
    queueChest(m, 'wood');
    m.cards.pile.fire = 0;
    m.cards.shards = 500;
    const w = world(m);
    w.game.homeUi.tab = 'battle';
    home(w.game);
    const frames = async (n: number) => {
      for (let i = 0; i < n; i++) {
        w.game['tick'](16);
        await flush();
      }
    };
    await frames(60);
    expect(fetched).toBe(1);
    now += CHUNK_BACKOFF_MS[0];
    await frames(60);
    expect(fetched).toBe(2);
    expect(w.save().cards.pending).toHaveLength(1);
    expect(notes).toEqual([]);
    // a potion panel's shard fill: a tap fetches at once and says so when it fails
    home(w.game, 'fire');
    w.stage.getChildByLabel('cards_fill', true)!.emit('pointertap', { stopPropagation() {} } as never);
    for (let i = 0; i < 5; i++) await flush();
    expect(fetched).toBe(3);
    expect(notes).toHaveLength(1);
  });
});
