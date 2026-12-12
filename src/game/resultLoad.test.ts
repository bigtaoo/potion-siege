import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../app';
import { lazyChunk } from '../core/lazyChunk';
import type { Battle } from '../sim/battle';
import { bareEnd } from '../view/overlay/bareEnd';
import { home } from './homeScreen';
import { leaveBare, nextAfterResult, resultCode, showResult } from './resultLoad';

vi.mock('../view/overlay/bareEnd', () => ({ bareEnd: vi.fn() }));
vi.mock('./homeScreen', () => ({ home: vi.fn() }));

const flush = () => new Promise((done) => setTimeout(done, 0));

/** A chunk whose fetch the test settles: `come()` or `fail()`. */
function slowChunk() {
  const code = { showEnd: vi.fn(), again: vi.fn(() => Promise.resolve()) };
  const asks: { ok: (m: typeof code) => void; no: (e: Error) => void }[] = [];
  const chunk = lazyChunk(() => new Promise<typeof code>((ok, no) => asks.push({ ok, no })));
  return { code, chunk, asks, come: () => asks[asks.length - 1]!.ok(code), fail: () => asks[asks.length - 1]!.no(new Error('offline')) };
}

function game(battle: Battle) {
  let screen = 'result';
  return {
    battle,
    autoplay: false,
    overlay: { hide: vi.fn() },
    flow: { is: (s: string) => s === screen },
    newBattle: vi.fn(),
    platform: { gameplayStart: vi.fn() },
    go: (s: string) => (screen = s),
  };
}

const b = { result: 'won' } as unknown as Battle;

describe("the result screen's chunk", () => {
  it('is in the tests from the start (testSetup), so a result shows at once', () => {
    expect(resultCode.mod).not.toBeNull();
  });

  it('a battle that ends before the chunk is in shows its result once it comes', async () => {
    const s = slowChunk();
    const g = game(b);
    showResult(g as unknown as Game, b, s.chunk);
    await flush();
    expect(s.code.showEnd).not.toHaveBeenCalled();
    s.come();
    await flush();
    expect(s.code.showEnd).toHaveBeenCalledWith(g, b);
    // and the next one shows at once
    showResult(g as unknown as Game, b, s.chunk);
    expect(s.code.showEnd).toHaveBeenCalledTimes(2);
  });

  it('nothing shows when the game left that result meanwhile', async () => {
    const s = slowChunk();
    const g = game(b);
    showResult(g as unknown as Game, b, s.chunk);
    g.go('home');
    s.come();
    await flush();
    expect(s.code.showEnd).not.toHaveBeenCalled();
  });

  it('a chunk that does not come puts the bare board up; its retry shows the result', async () => {
    const s = slowChunk();
    const g = game(b);
    vi.mocked(bareEnd).mockClear();
    showResult(g as unknown as Game, b, s.chunk);
    s.fail();
    await flush();
    expect(bareEnd).toHaveBeenCalledTimes(1);
    const [, retry, go] = vi.mocked(bareEnd).mock.calls[0]!;
    retry();
    expect(s.asks).toHaveLength(2);
    s.come();
    await flush();
    expect(s.code.showEnd).toHaveBeenCalledWith(g, b);
    go();
    expect(g.overlay.hide).toHaveBeenCalled();
    expect(home).toHaveBeenCalledWith(g);
  });

  it("the bot's next battle waits for the chunk, and goes on without it", async () => {
    const s = slowChunk();
    const g = { ...game(b), autoplay: true };
    nextAfterResult(g as unknown as Game, s.chunk);
    s.fail();
    await flush();
    expect(g.newBattle).toHaveBeenCalledWith('autoplay');
    expect(g.platform.gameplayStart).toHaveBeenCalled();
    nextAfterResult(g as unknown as Game, s.chunk);
    await flush();
    expect(s.asks).toHaveLength(1);
    expect(s.code.again).not.toHaveBeenCalled();
  });

  it('off the bare board without the bot goes home', () => {
    const g = game(b);
    vi.mocked(home).mockClear();
    leaveBare(g as unknown as Game);
    expect(home).toHaveBeenCalledTimes(1);
    expect(g.newBattle).not.toHaveBeenCalled();
  });
});
