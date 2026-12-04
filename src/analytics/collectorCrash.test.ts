// scripts/collector.mjs when things go wrong, run in-process (collectorHarness.ts): a write that
// fails is a 503 and the collector goes on, and the event files and save copies stop growing at
// their totals (scripts/eventFiles.mjs, scripts/saveVault.mjs). collectorProcess.test.ts starts
// the real thing.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventFiles } from '../../scripts/eventFiles.mjs';
import { SaveVault } from '../../scripts/saveVault.mjs';
import { DIR, lines, load, NOON, request, resetState, state, TODAY } from './collectorHarness';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

declare const process: { listeners: (event: string) => ((...args: unknown[]) => void)[] };

const EVENT = JSON.stringify([{ name: 'run_start', uid: 'u' }]);
const copy = (i: number) => JSON.stringify({ id: i.toString(16).padStart(24, '0'), token: 'b'.repeat(32), save: JSON.stringify({ runs: i }) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  resetState();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('a write that fails', () => {
  it('answers 503 to events, checkpoints and save copies, logs it, and keeps serving', async () => {
    const handler = await load();
    state.readOnly = true;
    expect(request(handler, 'POST', '/e', EVENT).res.status).toBe(503);
    expect(request(handler, 'GET', '/b?h=web&s=open_desktop&b=1').res.status).toBe(503);
    expect(request(handler, 'POST', '/s', copy(1)).res.status).toBe(503);
    expect(String(vi.mocked(console.log).mock.calls)).toContain('a request failed');
    // what is not JSON is still the sender's fault
    expect(request(handler, 'POST', '/e', '{oops').res.status).toBe(400);
    expect(request(handler, 'POST', '/e', '{}').res.status).toBe(400);
    state.readOnly = false;
    expect(request(handler, 'POST', '/e', EVENT).res.status).toBe(204);
    expect(lines(TODAY)).toHaveLength(1);
  });

  it('logs an error thrown outside a request instead of stopping', async () => {
    await load();
    const guards = process.listeners('uncaughtException').filter((f) => String(f).includes('collector: uncaught'));
    expect(guards).toHaveLength(1);
    guards[0](new Error('boom'));
    expect(String(vi.mocked(console.log).mock.calls)).toContain('collector: uncaught: Error: boom');
    // a second load adds no second guard
    await load();
    expect(process.listeners('uncaughtException').filter((f) => String(f).includes('collector: uncaught'))).toHaveLength(1);
  });
});

describe('the event files together', () => {
  it('stop growing at COLLECTOR_EVENT_BYTES, said once, and grow again once old days go', async () => {
    vi.stubEnv('COLLECTOR_EVENT_BYTES', '200');
    const handler = await load();
    for (let i = 0; i < 6; i++) expect(request(handler, 'POST', '/e', EVENT).res.status).toBe(204);
    const kept = String(state.files.get(TODAY)).length;
    expect(kept).toBeLessThanOrEqual(200);
    expect(lines(TODAY).length).toBeGreaterThan(0);
    expect(vi.mocked(console.log).mock.calls.filter(([m]) => String(m).includes('together'))).toHaveLength(1);
  });

  it('are counted from the disk at start and after each daily prune', () => {
    state.files.set(`${DIR}/events-2026-10-17.ndjson`, 'x'.repeat(50));
    state.files.set(`${DIR}/events-2025-01-01.ndjson`, 'x'.repeat(70));
    state.files.set(`${DIR}/other.txt`, 'x'.repeat(1000));
    const files = new EventFiles(DIR, 'unused', { maxTotal: 1000, log: () => {} });
    expect(files.total).toBe(120);
    files.prune(NOON);
    expect(files.total).toBe(50);
    expect(files.append(NOON, 'abc\n')).toBe('kept');
    expect(files.total).toBe(54);
    expect(files.append(NOON, 'y'.repeat(1000))).toBe('full');
  });
});

describe('the save copies together', () => {
  it('stop at COLLECTOR_SAVE_BYTES: no new copy and no bigger one, while a copy may shrink', async () => {
    vi.stubEnv('COLLECTOR_SAVE_BYTES', '530'); // two copies of 162 bytes and the 200 kept for an index
    const handler = await load();
    expect(request(handler, 'POST', '/s', copy(1)).res.status).toBe(204);
    expect(request(handler, 'POST', '/s', copy(2)).res.status).toBe(204);
    expect(request(handler, 'POST', '/s', copy(3)).res.status).toBe(507);
    const big = JSON.stringify({ id: '1'.padStart(24, '0'), token: 'b'.repeat(32), save: JSON.stringify({ runs: 1, pad: 'x'.repeat(400) }) });
    expect(request(handler, 'POST', '/s', big).res.status).toBe(507);
    const small = JSON.stringify({ id: '1'.padStart(24, '0'), token: 'b'.repeat(32), save: '{}' });
    expect(request(handler, 'POST', '/s', small).res.status).toBe(204);
  });

  it('are counted from the disk at start, kept up as copies change, and counted again on prune', () => {
    const v = new SaveVault(`${DIR}/saves`, () => {}, 10_000);
    expect(v.bytes).toBe(0);
    v.put({ id: 'a'.repeat(24), token: 'b'.repeat(32), acct: 'c'.repeat(16), save: '{"runs":3}' }, NOON);
    const total = [...state.files].filter(([f]) => f.startsWith(`${DIR}/saves/`)).reduce((n, [, d]) => n + d.length, 0);
    expect(v.bytes).toBe(total);
    expect(new SaveVault(`${DIR}/saves`, () => {}).bytes).toBe(total);
    state.files.clear();
    v.prune(NOON);
    expect(v.bytes).toBe(0);
  });
});
