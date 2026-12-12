import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHUNK_BACKOFF_MS, chunkClock, lazyChunk, onChunkFail } from './lazyChunk';

let now = 0;
chunkClock(() => now);

afterEach(() => {
  now = 0;
  onChunkFail(() => {});
});

const flush = () => new Promise((done) => setTimeout(done, 0));

describe('lazyChunk', () => {
  it('fetches once and keeps the module', async () => {
    const fetch = vi.fn(() => Promise.resolve({ n: 1 }));
    const c = lazyChunk(fetch);
    expect(c.mod).toBeNull();
    const [a, b] = await Promise.all([c.load(), c.load()]);
    expect(a).toBe(b);
    expect(c.mod).toBe(a);
    await c.load();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('after a failure waits before fetching again, longer each time, then fetches anew', async () => {
    let fail = true;
    const fetch = vi.fn(() => (fail ? Promise.reject(new Error('offline')) : Promise.resolve('m')));
    const c = lazyChunk(fetch);
    await expect(c.load()).rejects.toThrow('offline');
    // within the wait: no fetch
    now = CHUNK_BACKOFF_MS[0] - 1;
    await expect(c.load()).rejects.toThrow('waiting');
    expect(fetch).toHaveBeenCalledTimes(1);
    now = CHUNK_BACKOFF_MS[0];
    await expect(c.load()).rejects.toThrow('offline');
    expect(fetch).toHaveBeenCalledTimes(2);
    // the second wait is longer
    now += CHUNK_BACKOFF_MS[0];
    await expect(c.load()).rejects.toThrow('waiting');
    now = CHUNK_BACKOFF_MS[0] + CHUNK_BACKOFF_MS[1];
    fail = false;
    await expect(c.load()).resolves.toBe('m');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('the wait stops growing at its last step', async () => {
    const c = lazyChunk(() => Promise.reject(new Error('x')));
    for (let i = 0; i < CHUNK_BACKOFF_MS.length + 2; i++) {
      await c.load().catch(() => {});
      now += 60_000;
    }
    now -= 60_000;
    now += CHUNK_BACKOFF_MS[CHUNK_BACKOFF_MS.length - 1] - 1;
    await expect(c.load()).rejects.toThrow('waiting');
  });

  it('a tap fetches at once, even within the wait, and shows the note when it fails', async () => {
    const notice = vi.fn();
    onChunkFail(notice);
    const fetch = vi.fn(() => Promise.reject(new Error('offline')));
    const c = lazyChunk(fetch);
    await c.load().catch(() => {});
    const fn = vi.fn();
    c.use(fn);
    await flush();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fn).not.toHaveBeenCalled();
    expect(notice).toHaveBeenCalledTimes(1);
  });

  it('a tap hands the module over; what it throws stays quiet', async () => {
    const notice = vi.fn();
    onChunkFail(notice);
    const c = lazyChunk(() => Promise.resolve(7));
    const got: number[] = [];
    c.use((m) => got.push(m));
    c.use(() => {
      throw new Error('boom');
    });
    await flush();
    expect(got).toEqual([7]);
    expect(notice).not.toHaveBeenCalled();
  });

  it('quiet use shows no note and keeps the wait', async () => {
    const notice = vi.fn();
    onChunkFail(notice);
    const fetch = vi.fn(() => Promise.reject(new Error('offline')));
    const c = lazyChunk(fetch);
    const fn = vi.fn();
    c.quiet(fn);
    c.quiet(fn);
    await flush();
    c.quiet(fn);
    await flush();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fn).not.toHaveBeenCalled();
    expect(notice).not.toHaveBeenCalled();
  });
});
