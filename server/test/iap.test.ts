// The purchase ledger (server/iap.mjs): what a post must hold, the hosts' checks (Playgama's verify
// endpoint, Yandex's HMAC signature), an order counted once, and the mark a bad one leaves.

import { createHmac } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanIap, IapLedger, MAX_ORDERS, PLAYGAMA_VERIFY, playgamaCheck, playgamaOrder, yandexCheck } from '../iap.mjs';

const A = { id: 'a'.repeat(24), token: 'b'.repeat(32) };
const B = { id: 'c'.repeat(24), token: 'd'.repeat(32) };
const KEY = 'test-key';
const NOW = Date.UTC(2027, 2, 1);

/** A Yandex signed purchase: signature.base64(JSON), as getPayments({signed:true}) hands it back. */
function signed(data: unknown, key = KEY, url = false) {
  const body = Buffer.from(JSON.stringify({ algorithm: 'HMAC-SHA256', issuedAt: 1, data })).toString(url ? 'base64url' : 'base64');
  const sig = createHmac('sha256', key).update(body).digest(url ? 'base64url' : 'base64');
  return `${sig}.${body}`;
}

type Answer = { ok: boolean; status: number; json(): Promise<unknown> };
const answer = (status: number, doc: unknown): Answer => ({ ok: status < 300, status, json: async () => doc });

let dir = '';
let log: string[] = [];
let held = new Set([A.id, B.id]);
const vault = {
  copyOf: (id: string, token: string) => ([A, B].some((c) => held.has(c.id) && c.id === id && c.token === token) ? { at: 1, save: '{}' } : null),
  heldAt: (id: string) => (held.has(id) ? 1 : null),
};
const ledger = (opts: { yandexKey?: string; fetch?: (u: string, i: unknown) => Promise<Answer> } = {}) =>
  new IapLedger(dir, vault, { log: (l: string) => log.push(l), now: () => NOW, ...opts } as never);
const post = (who: typeof A, body: Record<string, unknown>) =>
  JSON.stringify({ ...who, platform: 'ios', product: 'noads', order: 'o-1', data: '', ...body });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'iap-'));
  log = [];
  held = new Set([A.id, B.id]);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('cleanIap', () => {
  it('takes a whole post and nothing short of one', () => {
    const ok = { ...A, platform: 'yandex', product: 'gems_m', order: 'tok-1', data: 'x.y' };
    expect(cleanIap(ok)).toEqual(ok);
    expect(cleanIap(null)).toBeNull();
    for (const bad of [
      { id: 'A'.repeat(24) },
      { token: 'short' },
      { platform: 'steam' },
      { product: 'gems_xl' },
      { order: '' },
      { order: 'has space' },
      { order: 'o'.repeat(201) },
      { data: 'x'.repeat(16 * 1024 + 1) },
      { data: 1 },
    ])
      expect(cleanIap({ ...ok, ...bad }), JSON.stringify(bad)).toBeNull();
  });
});

describe('yandexCheck', () => {
  it("passes the game's own signature over this order's token and product, base64 or base64url", () => {
    const one = { token: 't1', product: { id: 'gems_s' } };
    expect(yandexCheck(signed(one), KEY, 'gems_s', 't1')).toBe('ok');
    expect(yandexCheck(signed(one, KEY, true), KEY, 'gems_s', 't1')).toBe('ok');
    // getPurchases signs the whole list
    expect(yandexCheck(signed([{ token: 't0', productID: 'noads' }, { purchaseToken: 't2', productID: 'pass' }]), KEY, 'pass', 't2')).toBe('ok');
  });

  it('fails another key, another order, another product, a cut proof', () => {
    const one = { token: 't1', productID: 'gems_s' };
    expect(yandexCheck(signed(one, 'other'), KEY, 'gems_s', 't1')).toBe('bad');
    expect(yandexCheck(signed(one), KEY, 'gems_s', 't2')).toBe('bad');
    expect(yandexCheck(signed(one), KEY, 'gems_l', 't1')).toBe('bad');
    expect(yandexCheck('nodot', KEY, 'gems_s', 't1')).toBe('bad');
    const body = Buffer.from('not json').toString('base64');
    expect(yandexCheck(`${createHmac('sha256', KEY).update(body).digest('base64')}.${body}`, KEY, 'gems_s', 't1')).toBe('bad');
  });
});

describe('playgamaCheck', () => {
  it("sends the purchase to Playgama's verify endpoint and reads success and the product", async () => {
    const fetcher = vi.fn(async () => answer(200, { success: true, productId: 'pass' }));
    expect(await playgamaCheck(JSON.stringify({ id: 'pass', orderId: 'p1' }), 'pass', fetcher)).toBe('ok');
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, { body: string }];
    expect(url).toBe(PLAYGAMA_VERIFY);
    expect(JSON.parse(init.body)).toEqual({ platform: 'playgama', type: 'purchase', data: { id: 'pass', orderId: 'p1' } });
    expect(await playgamaCheck('{}', 'pass', async () => answer(200, { success: true }))).toBe('ok');
    expect(await playgamaCheck('{}', 'pass', async () => answer(200, { success: true, data: { productId: 'noads' } }))).toBe('bad');
    expect(await playgamaCheck('{}', 'pass', async () => answer(200, { success: false }))).toBe('bad');
    expect(await playgamaCheck('{}', 'pass', async () => answer(400, null))).toBe('bad');
    expect(await playgamaCheck('not json', 'pass', fetcher)).toBe('bad');
  });

  it('leaves it for later when Playgama does not answer', async () => {
    expect(await playgamaCheck('{}', 'pass', async () => answer(502, null))).toBe('later');
    expect(await playgamaCheck('{}', 'pass', async () => answer(429, null))).toBe('later');
    expect(await playgamaCheck('{}', 'pass', async () => Promise.reject(new Error('offline')))).toBe('later');
  });
});

describe('IapLedger', () => {
  it('keeps an order once for its copy, refuses it to another copy and marks that one', async () => {
    const l = ledger();
    expect(await l.answer(post(A, {}))).toEqual({ status: 200 });
    expect(await l.answer(post(A, {}))).toEqual({ status: 200 });
    expect(l.recordOf(A.id).orders).toEqual([{ o: 'o-1', p: 'noads', h: 'ios', at: NOW, c: 'unchecked' }]);
    expect(await l.answer(post(B, {}))).toEqual({ status: 422 });
    expect(l.marked(B.id)).toBe(true);
    expect(l.marked(A.id)).toBe(false);
    // the same order id on another host is another order
    expect(await l.answer(post(B, { platform: 'yandex' }))).toEqual({ status: 200 });
    // read back by a new ledger (a restart)
    const again = ledger();
    expect(await again.answer(post(B, { product: 'pass' }))).toEqual({ status: 422 });
    expect(JSON.parse(readFileSync(join(dir, 'orders.json'), 'utf8'))).toEqual({ 'ios:o-1': A.id, 'yandex:o-1': B.id });
  });

  it('answers 400 for no post and 404 for no copy', async () => {
    const l = ledger();
    expect(await l.answer('not json')).toEqual({ status: 400 });
    expect(await l.answer(post(A, { product: 'gold' }))).toEqual({ status: 400 });
    expect(await l.answer(post({ id: A.id, token: B.token }, {}))).toEqual({ status: 404 });
    expect(l.recordOf(A.id).orders).toEqual([]);
  });

  it('checks a Yandex purchase with the key, keeps it unchecked without one', async () => {
    const proof = signed({ token: 'y1', productID: 'gems_l' });
    const y = { platform: 'yandex', product: 'gems_l', order: 'y1', data: proof };
    expect(await ledger({ yandexKey: KEY }).answer(post(A, y))).toEqual({ status: 200 });
    expect(ledger().recordOf(A.id).orders[0].c).toBe('ok');
    const forged = { ...y, order: 'y2', data: signed({ token: 'y2', productID: 'gems_l' }, 'guess') };
    expect(await ledger({ yandexKey: KEY }).answer(post(B, forged))).toEqual({ status: 422 });
    expect(ledger().marked(B.id)).toBe(true);
    expect(log.some((l) => l.includes(`copy ${B.id} marked`))).toBe(true);
    expect(await ledger({ yandexKey: '' }).answer(post(A, { ...forged, order: 'y3' }))).toEqual({ status: 200 });
    expect(ledger().recordOf(A.id).orders[1].c).toBe('unchecked');
  });

  it("asks Playgama, keeps nothing while it does not answer, and lets the game send again", async () => {
    let up = false;
    const l = ledger({ fetch: async () => (up ? answer(200, { success: true, orderId: 'pg1' }) : answer(503, null)) });
    const p = post(A, { platform: 'playgama', product: 'gems_s', order: 'pg1', data: '{"id":"gems_s"}' });
    expect(await l.answer(p)).toEqual({ status: 503 });
    expect(l.recordOf(A.id).orders).toEqual([]);
    up = true;
    expect(await l.answer(p)).toEqual({ status: 200 });
    expect(l.recordOf(A.id).orders[0]).toMatchObject({ o: 'pg1', c: 'ok' });
  });

  it("keeps a Playgama order under the id Playgama's check names, never the post's own", async () => {
    const l = ledger({ fetch: async () => answer(200, { success: true, orderId: 'real-1', productId: 'gems_l' }) });
    const p = (order: string) => post(A, { platform: 'playgama', product: 'gems_l', order, data: '{"id":"gems_l","orderId":"real-1"}' });
    expect(await l.answer(p('made-up-1'))).toEqual({ status: 200 });
    // the same purchase sent again under new order ids is the one order
    expect(await l.answer(p('made-up-2'))).toEqual({ status: 200 });
    expect(await l.answer(p('made-up-3'))).toEqual({ status: 200 });
    expect(l.recordOf(A.id).orders).toEqual([{ o: 'real-1', p: 'gems_l', h: 'playgama', at: NOW, c: 'ok' }]);
    expect(JSON.parse(readFileSync(join(dir, 'orders.json'), 'utf8'))).toEqual({ 'playgama:real-1': A.id });
    // another copy sending it under any name is marked
    expect(await l.answer(post(B, { platform: 'playgama', product: 'gems_l', order: 'mine', data: '{"id":"gems_l","orderId":"real-1"}' }))).toEqual({
      status: 422,
    });
    expect(l.marked(B.id)).toBe(true);
  });

  it("names a Playgama order by the checked purchase when the check's answer has no order id", () => {
    expect(playgamaOrder({ success: true, orderId: 'x1' }, { orderId: 'other' })).toBe('x1');
    expect(playgamaOrder({ success: true, data: { orderId: 'x2' } }, {})).toBe('x2');
    expect(playgamaOrder({ success: true }, { orderId: 'x3' })).toBe('x3');
    const a = playgamaOrder({ success: true }, { id: 'gems_s', token: 't', n: [1, { b: 2, a: 1 }] });
    expect(a).toMatch(/^sha256:[0-9a-f]{64}$/);
    // the same purchase with its keys in another order is the same order
    expect(playgamaOrder({ success: true }, { n: [1, { a: 1, b: 2 }], token: 't', id: 'gems_s' })).toBe(a);
    expect(playgamaOrder({ success: true }, { id: 'gems_s', token: 'u' })).not.toBe(a);
    expect(playgamaOrder({ success: true, orderId: 'has space' }, null)).toMatch(/^sha256:/);
  });

  it('answers a second post of an order being checked with 503, and a full record with 429', async () => {
    let open: (a: Answer) => void = () => {};
    const l = ledger({ fetch: () => new Promise<Answer>((r) => (open = r)) });
    const p = post(A, { platform: 'playgama', order: 'pg2', data: '{}' });
    const first = l.answer(p);
    expect(await l.answer(p)).toEqual({ status: 503 });
    open(answer(200, { success: true }));
    expect(await first).toEqual({ status: 200 });
    l.write(`${B.id}.json`, { orders: Array.from({ length: MAX_ORDERS }, (_, i) => ({ o: `x${i}`, p: 'gems_s', h: 'ios', at: 1, c: 'unchecked' })) });
    expect(await l.answer(post(B, { order: 'one-more' }))).toEqual({ status: 429 });
  });
});

describe('prune', () => {
  it('drops the record and orders of a copy the vault no longer holds, and keeps the rest', async () => {
    const l = ledger();
    expect((await l.answer(post(A, { order: 'a-1' }))).status).toBe(200);
    expect((await l.answer(post(B, { order: 'b-1' }))).status).toBe(200);
    expect(l.prune()).toBe(0);
    held.delete(A.id);
    expect(l.prune()).toBe(1);
    expect(existsSync(join(dir, `${A.id}.json`))).toBe(false);
    expect(existsSync(join(dir, `${B.id}.json`))).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, 'orders.json'), 'utf8'))).toEqual({ 'ios:b-1': B.id });
    expect(new IapLedger(dir, vault, { log: () => {} }).orders).toEqual({ 'ios:b-1': B.id });
    expect(log.at(-1)).toContain('dropped 1 purchase record');
  });

  it('drops an order whose copy has no record (a crash between the two writes) and leaves other files alone', () => {
    writeFileSync(join(dir, 'orders.json'), JSON.stringify({ 'ios:x': A.id, 'ios:y': 'e'.repeat(24) }));
    writeFileSync(join(dir, 'notes.txt'), 'x');
    const l = ledger();
    expect(l.prune()).toBe(0);
    expect(l.orders).toEqual({ 'ios:x': A.id });
    expect(existsSync(join(dir, 'notes.txt'))).toBe(true);
  });

  it('keeps the record of a copy whose post is being checked', async () => {
    let free: (a: Answer) => void = () => {};
    const l = ledger({ fetch: () => new Promise<Answer>((r) => (free = r)) });
    writeFileSync(join(dir, `${A.id}.json`), JSON.stringify({ orders: [] }));
    const going = l.answer(post(A, { platform: 'playgama', order: 'p-1', data: JSON.stringify({ id: 'p-1', productID: 'noads' }) }));
    held.delete(A.id);
    expect(l.prune()).toBe(0);
    expect(existsSync(join(dir, `${A.id}.json`))).toBe(true);
    free(answer(500, {}));
    await going;
  });
});
