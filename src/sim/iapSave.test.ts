import { describe, expect, it } from 'vitest';
import { DONE_MAX, markGranted, markSent, newIap, owns, parseIap, setOwned, UNSENT_MAX } from './iapSave';
import { newMeta, parseMeta, SAVE_VERSION } from './meta';

// S21's part of the save (design §7): what was bought, read with every save.

const order = (id: string, product = 'gems_s') => ({ id, product, platform: 'playgama', data: `{"orderId":"${id}"}` });

describe('the iap field', () => {
  it('is v5: a v4 save reads with nothing bought and is written back as v5', () => {
    expect(SAVE_VERSION).toBe(5);
    const v4 = JSON.parse(JSON.stringify({ ...newMeta(), v: 4 })) as Record<string, unknown>;
    delete v4.iap;
    const m = parseMeta(JSON.stringify(v4));
    expect(m.v).toBe(5);
    expect(m.iap).toEqual(newIap());
  });

  it('keeps what was bought through a save and a read', () => {
    const m = newMeta();
    setOwned(m.iap, 'starter', true);
    setOwned(m.iap, 'noads', true);
    markGranted(m.iap, order('a1'));
    const again = parseMeta(JSON.stringify(m));
    expect(again.iap.owned).toEqual(['noads', 'starter']);
    expect(again.iap.done).toEqual(['a1']);
    expect(again.iap.unsent).toEqual([order('a1')]);
  });

  it('survives a newer build and back (the rollback case)', () => {
    const iap = { owned: ['noads'], done: ['x'], unsent: [], later: 1 };
    const newer = { ...newMeta(), v: SAVE_VERSION + 1, iap };
    let m = parseMeta(JSON.stringify(newer));
    for (let i = 0; i < 2; i++) m = parseMeta(JSON.stringify(m));
    expect(JSON.parse(JSON.stringify(m)).iap).toEqual(iap);
    expect(owns(m.iap, 'noads')).toBe(true);
  });

  it('drops what does not fit', () => {
    const iap = parseIap({
      owned: ['noads', 'gems_l', 7, 'noads'],
      done: ['a', 'a', '', 3, 'x'.repeat(201)],
      unsent: [order('b'), { id: 'c' }, null, { ...order('d'), data: 'x'.repeat(4001) }],
    });
    expect(iap).toEqual({ owned: ['noads'], done: ['a'], unsent: [order('b')] });
    for (const bad of [null, [], 'x', 3]) expect(parseIap(bad)).toEqual(newIap());
  });

  it('keeps the last DONE_MAX orders and UNSENT_MAX unsent, oldest out first', () => {
    const s = newIap();
    for (let i = 0; i < DONE_MAX + 5; i++) markGranted(s, order(`o${i}`));
    expect(s.done).toHaveLength(DONE_MAX);
    expect(s.done[0]).toBe('o5');
    expect(s.unsent).toHaveLength(UNSENT_MAX);
    markSent(s, `o${DONE_MAX + 4}`);
    expect(s.unsent.some((u) => u.id === `o${DONE_MAX + 4}`)).toBe(false);
  });

  it('owns and loses a permanent product (an iOS refund)', () => {
    const s = newIap();
    setOwned(s, 'noads', true);
    setOwned(s, 'noads', true);
    expect(s.owned).toEqual(['noads']);
    setOwned(s, 'noads', false);
    expect(owns(s, 'noads')).toBe(false);
  });

  it('a granted order given again is the same order once', () => {
    const s = newIap();
    markGranted(s, order('a'));
    markGranted(s, order('a'));
    expect([s.done, s.unsent.length]).toEqual([['a'], 1]);
  });
});
