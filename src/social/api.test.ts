import { describe, expect, it } from 'vitest';
import { BackedBoard, sendOnly } from '../board/backedBoard';
import { ServerBoard, type CopySource } from '../board/serverBoard';
import type { Leaderboard } from '../board/types';
import { SocialApi, socialOf, type Fetch } from './api';

const copies = (key: { id: string; token: string } | null = { id: 'id1', token: 'tok' }): CopySource => ({ copyKey: () => key, flush: () => {} });

/** A collector that answers `status` with `doc`, and the posts it got. */
function collector(status: number, doc: unknown = {}) {
  const posts: { url: string; body: Record<string, unknown> }[] = [];
  const fetcher: Fetch = (url, init) => {
    posts.push({ url, body: JSON.parse(init.body) as Record<string, unknown> });
    return Promise.resolve({ status, json: () => Promise.resolve(doc) });
  };
  return { posts, fetcher };
}

const run = { save: '{}', replay: { v: 1 }, wave: 7, ticks: 99 };

describe('the social calls', () => {
  it('posts each op with the save copy, plain text', async () => {
    const c = collector(200, { me: null, friends: [] });
    const api = new SocialApi('https://x.test', copies(), 'web', c.fetcher);
    expect(api.ready()).toBe(true);
    expect(await api.friends('list')).toEqual({ ok: true, doc: { me: null, friends: [] } });
    await api.friends('add', { code: 'ABCDEF12' });
    await api.friends('block', { tag: 'ABC123' });
    await api.inbox();
    await api.send(['ABC123'], '2026-W50', run);
    await api.answer('c9', run);
    expect(c.posts.map((p) => p.url)).toEqual([...Array(3).fill('https://x.test/f'), ...Array(3).fill('https://x.test/d')]);
    expect(c.posts[0]?.body).toEqual({ op: 'list', id: 'id1', token: 'tok' });
    expect(c.posts[1]?.body).toMatchObject({ op: 'add', code: 'ABCDEF12' });
    expect(c.posts[2]?.body).toMatchObject({ op: 'block', tag: 'ABC123' });
    expect(c.posts[4]?.body).toMatchObject({ op: 'send', to: ['ABC123'], week: '2026-W50', wave: 7, ticks: 99, platform: 'web' });
    expect(c.posts[5]?.body).toMatchObject({ op: 'answer', cid: 'c9', save: '{}', replay: { v: 1 } });
  });
  it('sends no platform where it has none', async () => {
    const c = collector(202, { cid: 'c1' });
    expect(await new SocialApi('u', copies(), '', c.fetcher).send([], 'w', run)).toEqual({ ok: true, doc: { cid: 'c1' } });
    expect(c.posts[0]?.body).not.toHaveProperty('platform');
  });
  it('asks nothing before the save has a copy', async () => {
    const c = collector(200);
    const api = new SocialApi('u', copies(null), '', c.fetcher);
    expect(api.ready()).toBe(false);
    expect(await api.friends('me')).toEqual({ ok: false, why: 'noCopy' });
    expect(c.posts).toEqual([]);
  });
  it('words each failure', async () => {
    const why = async (status: number, doc: unknown = {}, op: 'list' | 'add' = 'list') => {
      const api = new SocialApi('u', copies(), '', collector(status, doc).fetcher);
      const res = op === 'add' ? await api.friends('add', { code: 'X' }) : await api.friends('list');
      return res.ok ? null : res.why;
    };
    expect(await why(409, { why: 'self' })).toBe('self');
    expect(await why(409, { why: 'their full' })).toBe('full');
    expect(await why(409, { why: 'not friends' })).toBe('notFound');
    expect(await why(409, { why: 'version' })).toBe('version');
    expect(await why(409, null)).toBe('failed');
    expect(await why(404)).toBe('noCopy');
    expect(await why(404, {}, 'add')).toBe('notFound');
    expect(await why(429)).toBe('busy');
    expect(await why(400)).toBe('failed');
    expect(await why(503)).toBe('failed');
    const down = new SocialApi('u', copies(), '', () => Promise.reject(new Error('net')));
    expect(await down.inbox()).toEqual({ ok: false, why: 'offline' });
  });
  it('reads a body that is not JSON as nothing', async () => {
    const api = new SocialApi('u', copies(), '', () => Promise.resolve({ status: 409, json: () => Promise.reject(new Error('html')) }));
    expect(await api.inbox()).toEqual({ ok: false, why: 'failed' });
  });
});

describe('where the social calls go', () => {
  const ours = new ServerBoard('https://c.test/l', copies(), { later: () => 0 }, 'crazygames');
  it('beside our board, or ours behind a portal board', () => {
    expect(socialOf(ours, 'web')?.url).toBe('https://c.test');
    const portal = { submit: () => {}, page: () => Promise.resolve(null) } as unknown as Leaderboard;
    const api = socialOf(new BackedBoard(portal, ours), 'crazygames');
    expect(api?.url).toBe('https://c.test');
    expect(api?.platform).toBe('crazygames');
    expect(socialOf(new BackedBoard(ours, portal), 'x')).toBeNull();
  });
  it('none on Yandex, with no board, or with a portal board only', () => {
    expect(socialOf(ours, 'yandex')).toBeNull();
    expect(socialOf(null, 'web')).toBeNull();
    expect(socialOf(undefined, 'web')).toBeNull();
    expect(socialOf({ submit: () => {} } as unknown as Leaderboard, 'web')).toBeNull();
  });
  it("none where the host shows nothing of ours (Playgama's 1.2.5), even on its QA tool", () => {
    const portal = { submit: () => {}, top: () => Promise.resolve(null) } as unknown as Leaderboard;
    expect(socialOf(sendOnly(portal, ours), 'web')).toBeNull();
    expect(socialOf(sendOnly(null, ours), 'playgama')).toBeNull();
  });
});
