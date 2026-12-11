// The file loader (fileBank.ts): nothing before game_ready, a few fetches at a time in the order
// wanted, decoding once the context exists, loop bytes kept for a second decode, failures given up.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeContext } from './fakeAudio';
import { FETCH_MAX, FileBank, type FileKey } from './fileBank';

afterEach(() => {
  vi.unstubAllGlobals();
  FakeContext.made = [];
});

const flush = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await new Promise<void>((r) => setTimeout(r, 0));
};

/** A fetch that serves `url.length * 10` bytes, held back while `hold` is on, failing what `fail` names. */
function serve(fail: (url: string) => boolean = () => false) {
  const asked: string[] = [];
  const held: (() => void)[] = [];
  const state = { hold: false };
  vi.stubGlobal('fetch', (url: string) => {
    asked.push(url);
    const reply = () => (fail(url) ? { ok: false, status: 404 } : { ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(url.length * 10)) });
    if (!state.hold) return Promise.resolve(reply());
    return new Promise((r) => held.push(() => r(reply())));
  });
  return { asked, held, state };
}

/** A bank over `wants` (all of them until decoded), with what it got and lost. */
function bank(wants: FileKey[]) {
  const got = new Map<FileKey, AudioBuffer>();
  const lost: FileKey[] = [];
  const b = new FileBank(
    () => wants.filter((k) => !got.has(k)),
    (k) => `/${k.replace(':', '/')}.mp3`,
    (k, buf) => got.set(k, buf),
    (k) => lost.push(k),
  );
  return { b, got, lost, wants };
}

describe('the sound file bank', () => {
  it('fetches nothing before game_ready, then what is wanted, in order', async () => {
    const { asked } = serve();
    const { b } = bank(['sfx:tap', 'music:boss']);
    b.kick();
    b.attach(new FakeContext() as unknown as AudioContext);
    await flush();
    expect(asked).toEqual([]);
    b.open();
    expect(asked).toEqual(['/sfx/tap.mp3', '/music/boss.mp3']);
  });

  it('keeps at most a few fetches out at once', async () => {
    const { asked, held, state } = serve();
    state.hold = true;
    const keys: FileKey[] = ['sfx:a', 'sfx:b', 'sfx:c', 'sfx:d', 'sfx:e', 'sfx:f'];
    const { b } = bank(keys);
    b.open();
    expect(asked).toHaveLength(FETCH_MAX);
    held.shift()!();
    await flush();
    expect(asked).toEqual(['/sfx/a.mp3', '/sfx/b.mp3', '/sfx/c.mp3', '/sfx/d.mp3', '/sfx/e.mp3']);
  });

  it('holds the bytes until the context exists, then decodes a copy', async () => {
    serve();
    const { b, got } = bank(['sfx:tap']);
    b.open();
    await flush();
    expect(got.size).toBe(0);
    const ctx = new FakeContext();
    const decode = vi.spyOn(ctx, 'decodeAudioData');
    b.attach(ctx as unknown as AudioContext);
    await flush();
    expect(got.get('sfx:tap')?.length).toBe('/sfx/tap.mp3'.length * 10);
    expect(decode).toHaveBeenCalledTimes(1);
  });

  it("keeps a loop's bytes, so it decodes again without a new fetch; an effect's go", async () => {
    const { asked } = serve();
    const { b, got } = bank(['sfx:tap', 'music:boss']);
    b.open();
    b.attach(new FakeContext() as unknown as AudioContext);
    await flush();
    expect([...got.keys()]).toEqual(['sfx:tap', 'music:boss']);
    got.delete('music:boss');
    got.delete('sfx:tap');
    b.kick();
    await flush();
    expect(got.has('music:boss')).toBe(true);
    expect(asked.filter((u) => u.includes('boss'))).toHaveLength(1);
    // the effect's bytes are gone and it was fetched once: it is not fetched again
    expect(got.has('sfx:tap')).toBe(false);
    expect(asked.filter((u) => u.includes('tap'))).toHaveLength(1);
  });

  it('gives up a file that is missing, and never asks for it again', async () => {
    const { asked } = serve((u) => u.includes('boss'));
    const { b, got, lost } = bank(['music:boss', 'sfx:tap']);
    b.open();
    b.attach(new FakeContext() as unknown as AudioContext);
    await flush();
    expect(lost).toEqual(['music:boss']);
    expect(b.gaveUp('music:boss')).toBe(true);
    expect(b.gaveUp('sfx:tap')).toBe(false);
    expect(got.has('sfx:tap')).toBe(true);
    b.kick();
    await flush();
    expect(asked.filter((u) => u.includes('boss'))).toHaveLength(1);
  });

  it('gives up a file whose fetch throws or that does not decode', async () => {
    vi.stubGlobal('fetch', () => {
      throw new Error('offline');
    });
    const first = bank(['sfx:tap']);
    first.b.open();
    await flush();
    expect(first.lost).toEqual(['sfx:tap']);

    serve();
    const ctx = new FakeContext();
    ctx.decodeAudioData = () => Promise.reject(new Error('bad mp3'));
    const second = bank(['sfx:tap']);
    second.b.open();
    second.b.attach(ctx as unknown as AudioContext);
    await flush();
    expect(second.lost).toEqual(['sfx:tap']);

    const odd = new FakeContext();
    odd.decodeAudioData = () => {
      throw new Error('detached');
    };
    const third = bank(['music:boss']);
    third.b.open();
    third.b.attach(odd as unknown as AudioContext);
    await flush();
    expect(third.lost).toEqual(['music:boss']);
  });

  it('does not decode one file twice at once', async () => {
    serve();
    const ctx = new FakeContext();
    let done: (() => void) | null = null;
    const decode = vi.fn(
      (data: ArrayBuffer) =>
        new Promise((r) => {
          done = () => r({ length: data.byteLength });
        }),
    );
    ctx.decodeAudioData = decode as unknown as FakeContext['decodeAudioData'];
    const { b, got } = bank(['music:boss']);
    b.open();
    b.attach(ctx as unknown as AudioContext);
    await flush();
    b.kick();
    b.kick();
    expect(decode).toHaveBeenCalledTimes(1);
    done!();
    await flush();
    expect(got.has('music:boss')).toBe(true);
  });
});
