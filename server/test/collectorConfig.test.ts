// GET /c on the collector (server/remoteConfig.mjs): the signed table in <dir>/remote.json while
// the rules allow it, re-read when the file changes, 204 otherwise; and the bucket and table in
// effect kept on each event.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rateOf } from '../collectorLimits.mjs';
import { CONFIG_MAX_AGE, RemoteConfig, servedSets } from '../remoteConfig.mjs';
import { generateKeys, signTable } from '../../scripts/remoteConfig.mjs';
import { DIR, lines, load, NOON, request, resetState, state, TODAY } from './collectorHarness';
import { goodEvent } from './eventFixtures';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const FILE = `${DIR}/remote.json`;
const put = (text: string, at = Date.now()) => {
  state.files.set(FILE, text);
  state.mtimes.set(FILE, at);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  resetState();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('GET /c', () => {
  it('answers 204 with no table, and the envelope once the owner copies one in', async () => {
    const handler = await load();
    expect(rateOf('GET', '/c')).toBe('config');
    const none = request(handler, 'GET', '/c').res;
    expect(none.status).toBe(204);
    expect(none.headers['Cache-Control']).toBe(`public, max-age=${CONFIG_MAX_AGE}`);
    const { privateJwk } = await generateKeys();
    const env = await signTable({ id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } }, privateJwk);
    put(JSON.stringify(env));
    const got = request(handler, 'GET', '/c').res;
    expect(got.status).toBe(200);
    expect(got.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(JSON.parse(got.body ?? '')).toEqual(env);
    const next = await signTable({ id: 'ramp6', set: { 'waves.ramp': [6] } }, privateJwk);
    put(JSON.stringify(next), Date.now() + 1000);
    expect(JSON.parse(request(handler, 'GET', '/c').res.body ?? '')).toEqual(next);
    state.files.delete(FILE);
    expect(request(handler, 'GET', '/c').res.status).toBe(204);
  });

  it('serves no table the rules refuse, and says so in the log', async () => {
    const handler = await load();
    const body = JSON.stringify({ id: 'bad', set: { 'meta.heroMax': 99 } });
    put(JSON.stringify({ body, sig: `${'A'.repeat(86)}==` }));
    expect(request(handler, 'GET', '/c').res.status).toBe(204);
    expect(String(vi.mocked(console.log).mock.calls.at(-1)?.[0])).toMatch(/refused.*meta.heroMax/);
    put('not json', Date.now() + 1000);
    expect(request(handler, 'GET', '/c').res.status).toBe(204);
  });

  it('serves a table with events, lets the page read its Date, and refuses one whose events break the rules', async () => {
    const handler = await load();
    const { privateJwk } = await generateKeys();
    const env = await signTable({ id: 'ev1', set: {}, events: [goodEvent()] }, privateJwk);
    put(JSON.stringify(env));
    const got = request(handler, 'GET', '/c').res;
    expect(got.status).toBe(200);
    expect(got.headers['Access-Control-Expose-Headers']).toBe('Date, Age');
    const body = JSON.stringify({ id: 'ev2', set: {}, events: [{ ...goodEvent(), kind: 'raid' }] });
    put(JSON.stringify({ body, sig: `${'A'.repeat(86)}==` }), Date.now() + 1000);
    const refused = request(handler, 'GET', '/c').res;
    expect(refused.status).toBe(204);
    expect(refused.headers['Access-Control-Expose-Headers']).toBe('Date, Age');
    expect(String(vi.mocked(console.log).mock.calls.at(-1)?.[0])).toMatch(/refused.*kind must be/);
  });

  it('is charged to its own budget', async () => {
    const handler = await load();
    const ip = { 'cf-connecting-ip': '9.9.9.9' };
    for (let i = 0; i < 30; i++) expect(request(handler, 'GET', '/c', undefined, ip).res.status).toBe(204);
    expect(request(handler, 'GET', '/c', undefined, ip).res.status).toBe(429);
    expect(request(handler, 'POST', '/c', '{}').res.status).toBe(404);
  });
});

describe('the tables a board run may use', () => {
  it('are the table served now and the one before it, read again when the file changes', async () => {
    const config = new RemoteConfig(FILE, () => {});
    expect(config.tables()).toEqual([null, null]);
    const { privateJwk } = await generateKeys();
    const a = { id: 'easy', set: { 'endless.hpScale': 0.9 } };
    put(JSON.stringify(await signTable(a, privateJwk)));
    expect(config.tables()).toEqual([a, null]);
    // the same table signed again is no new table
    put(JSON.stringify(await signTable(a, privateJwk)), Date.now() + 1000);
    expect(config.tables()).toEqual([a, null]);
    const b = { id: 'ramp6', set: { 'waves.ramp': [6] } };
    put(JSON.stringify(await signTable(b, privateJwk)), Date.now() + 2000);
    expect(config.tables()).toEqual([b, a]);
    state.files.delete(FILE);
    expect(config.tables()).toEqual([null, b]);
    put('not json', Date.now() + 3000);
    expect(config.tables()).toEqual([null, b]);
    expect(config.served()).toEqual([{ id: 'ramp6', set: { 'waves.ramp': [6] } }]);
  });

  it('serve each table’s own set and each bucket’s set with its arm, once each', () => {
    const t = { id: 'live', set: { 'meta.reward.perWave': 3 }, buckets: { '0-4': { 'endless.hpScale': 1.2 } } };
    expect(servedSets([t, null, t])).toEqual([
      { id: 'live', set: { 'meta.reward.perWave': 3 } },
      { id: 'live', set: { 'meta.reward.perWave': 3, 'endless.hpScale': 1.2 }, arm: '0-4' },
    ]);
    expect(servedSets([null, null])).toEqual([]);
  });
});

describe('events with a bucket', () => {
  it('keep the bucket and the table in effect, and drop an event whose bucket is no bucket', async () => {
    const handler = await load();
    const ev = { name: 'run_start', uid: 'p1', ts: NOON, bucket: 3, cfg: 'ramp5:0-4' };
    request(handler, 'POST', '/e', JSON.stringify([ev, { ...ev, bucket: 10 }, { ...ev, bucket: 1.5 }, { ...ev, cfg: 'x'.repeat(49) }]));
    const kept = lines(TODAY);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ bucket: 3, cfg: 'ramp5:0-4' });
  });
});
