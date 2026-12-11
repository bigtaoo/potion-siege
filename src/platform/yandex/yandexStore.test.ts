import { describe, expect, it } from 'vitest';
import { SAVE_MS, YandexStore } from './yandexStore';

function sdk(stored: Record<string, string> = {}) {
  const saved: [Record<string, string>, boolean][] = [];
  return {
    saved,
    load: async () => new Map(Object.entries(stored)),
    save: (data: Map<string, string>, flush: boolean) => void saved.push([Object.fromEntries(data), flush]),
  };
}

function clock() {
  const queue: { fn: () => void; ms: number }[] = [];
  return { queue, later: (fn: () => void, ms: number) => void queue.push({ fn, ms }), run: () => queue.splice(0).forEach((t) => t.fn()) };
}

describe('YandexStore', () => {
  it('reads what Yandex holds at boot', async () => {
    const store = await YandexStore.create(sdk({ a: '1' }), clock().later, () => false);
    expect([store.getItem('a'), store.getItem('b')]).toEqual(['1', null]);
  });

  it('sends a burst of writes as one whole object after SAVE_MS', async () => {
    const s = sdk({ a: '1' });
    const c = clock();
    const store = await YandexStore.create(s, c.later, () => false);
    store.setItem('b', '2');
    store.setItem('c', '3');
    expect(store.getItem('b')).toBe('2');
    expect([s.saved.length, c.queue.map((t) => t.ms)]).toEqual([0, [SAVE_MS]]);
    c.run();
    expect(s.saved).toEqual([[{ a: '1', b: '2', c: '3' }, false]]);
    // nothing new, nothing sent
    store.setItem('c', '3');
    void store.flush();
    expect(s.saved.length).toBe(1);
  });

  it('writes at once, flushed, while the page is hidden or on flush', async () => {
    const s = sdk();
    let hidden = true;
    const c = clock();
    const store = await YandexStore.create(s, c.later, () => hidden);
    store.setItem('a', '1');
    hidden = false;
    store.setItem('b', '2');
    void store.flush();
    c.run();
    expect(s.saved).toEqual([
      [{ a: '1' }, true],
      [{ a: '1', b: '2' }, true],
    ]);
  });
});
