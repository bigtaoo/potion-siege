import { describe, expect, it } from 'vitest';
import { backed } from '../board/backedBoard';
import { ServerBoard } from '../board/serverBoard';
import { senderOf } from './send';

const u = { id: 'o1', product: 'gems_s', platform: 'yandex', data: 'sig' };
const copies = (key: { id: string; token: string } | null) => ({ copyKey: () => key, flush: () => {} });

describe('POST /iap', () => {
  it('posts the order with the save copy to the server beside the board', async () => {
    const calls: { url: string; body: string }[] = [];
    const board = new ServerBoard('https://ps.example/l', copies({ id: 'c1', token: 't1' }));
    const send = senderOf(board, (url, init) => {
      calls.push({ url, body: init.body });
      return Promise.resolve({ status: 200 });
    });
    expect(await send(u)).toBe('ok');
    expect(calls[0].url).toBe('https://ps.example/iap');
    expect(JSON.parse(calls[0].body)).toEqual({ id: 'c1', token: 't1', platform: 'yandex', product: 'gems_s', order: 'o1', data: 'sig' });
  });

  it('finds the server behind a host board too', async () => {
    const shown = { submit: () => {}, top: () => Promise.resolve(null) } as unknown as Parameters<typeof backed>[0];
    const board = backed(shown, new ServerBoard('https://ps.example/l', copies({ id: 'c', token: 't' })));
    expect(await senderOf(board, () => Promise.resolve({ status: 200 }))(u)).toBe('ok');
  });

  it('waits with no server, no copy, offline or a server error; drops a refused proof', async () => {
    expect(await senderOf(null)(u)).toBe('later');
    expect(await senderOf(new ServerBoard('https://p/l', copies(null)), () => Promise.resolve({ status: 200 }))(u)).toBe('later');
    const board = new ServerBoard('https://p/l', copies({ id: 'c', token: 't' }));
    expect(await senderOf(board, () => Promise.reject(new Error('offline')))(u)).toBe('later');
    expect(await senderOf(board, () => Promise.resolve({ status: 503 }))(u)).toBe('later');
    expect(await senderOf(board, () => Promise.resolve({ status: 422 }))(u)).toBe('bad');
  });
});
