// The real collector (node scripts/collector.mjs) on a temp directory, over real HTTP: a write that
// fails is answered 503 and the process goes on serving. collectorCrash.test.ts covers the same
// in-process, with the caps.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCollector, tempDir } from './realProcess.mjs';

const today = () => new Date().toISOString().slice(0, 10);
const EVENT = JSON.stringify([{ name: 'run_start', uid: 'u' }]);
const COPY = JSON.stringify({ id: 'a'.repeat(24), token: 'b'.repeat(32), save: '{"runs":1}' });

let box: ReturnType<typeof tempDir>;
let collector: ReturnType<typeof startCollector>;
let base = '';

async function send(method: string, path: string, body?: string): Promise<number> {
  const res = await fetch(`${base}${path}`, { method, body });
  await res.arrayBuffer();
  return res.status;
}

beforeAll(async () => {
  const fs = await import('node:fs' as string);
  box = tempDir('collector');
  // the files the collector would write are directories, so each write fails
  fs.mkdirSync(`${box.dir}/events-${today()}.ndjson`);
  fs.mkdirSync(`${box.dir}/saves/${'a'.repeat(24)}.json.tmp`, { recursive: true });
  collector = startCollector({ COLLECTOR_DIR: box.dir });
  base = `http://127.0.0.1:${await collector.ready}`;
});

afterAll(async () => {
  await collector?.stop();
  box?.drop();
});

describe('the collector process', () => {
  it('answers 503 to writes that fail, 400 to bodies that are not JSON, and keeps serving', async () => {
    expect(await send('GET', '/health')).toBe(200);
    expect(await send('POST', '/e', EVENT)).toBe(503);
    expect(await send('GET', '/b?h=web&s=open_desktop&b=1')).toBe(503);
    expect(await send('POST', '/s', COPY)).toBe(503);
    expect(await send('POST', '/e', '{oops')).toBe(400);
    expect(await send('POST', '/r', '{oops')).toBe(400);
    expect(await send('GET', '/l?board=endless')).toBe(200);
    expect(await send('GET', '/health')).toBe(200);
    expect(collector.alive()).toBe(true);
    expect(collector.output()).toContain('a request failed');
  });

  it('fails when its port is taken, instead of ending as if stopped on purpose', async () => {
    const port = await collector.ready;
    const second = startCollector({ COLLECTOR_DIR: box.dir, PORT: String(port) });
    expect(await second.exited).toBe(1);
    expect(second.output()).toContain(`could not listen on :${port}`);
    expect(collector.alive()).toBe(true);
  });
});
