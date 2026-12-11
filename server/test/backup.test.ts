// The nightly backup (server/backup.mjs) on temp folders and a stand-in bucket: what it gzips,
// what its snapshot holds, what goes off-site and what is dropped there and here, and when its
// healthcheck passes.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { daysBefore, due, expired, healthy, pass, readStatus, sleepUntil, slots, STALE_MS } from '../backup.mjs';
import { Bucket } from '../s3.mjs';
import { fakeS3, type FakeS3 } from './fakeS3';

const at = (iso: string): number => Date.parse(iso);
const NOW = at('2026-12-08T03:00:00Z');

describe('the schedule', () => {
  it('runs at 03:00 UTC: the last slot at or before now, the next a day on', () => {
    expect(slots(at('2026-12-08T02:59:59Z'))).toEqual({ last: at('2026-12-07T03:00:00Z'), next: NOW });
    expect(slots(NOW)).toEqual({ last: NOW, next: at('2026-12-09T03:00:00Z') });
    expect(slots(at('2026-12-08T23:00:00Z')).last).toBe(NOW);
  });

  it('sleeps again when a timer wakes a little early, so the pass runs once, at its time', async () => {
    let clock = NOW - 5000;
    const naps: number[] = [];
    // the first timer wakes a millisecond early, as Node's can
    const sleep = async (ms: number): Promise<void> => {
      naps.push(ms);
      clock += naps.length === 1 ? ms - 1 : ms;
    };
    await sleepUntil(NOW, () => clock, sleep);
    expect(naps).toEqual([5000, 1]);
    expect(clock).toBe(NOW);
    await sleepUntil(NOW - 1, () => clock, sleep);
    expect(naps).toHaveLength(2);
  });

  it('is due when no pass ran since the last slot', () => {
    expect(due(null, NOW)).toBe(true);
    const status = { at: at('2026-12-07T03:00:01Z'), ok: true, offsite: 'ok' } as never;
    expect(due(status, at('2026-12-08T02:00:00Z'))).toBe(false);
    expect(due(status, at('2026-12-08T03:00:01Z'))).toBe(true);
  });

  it('is healthy while the last pass is recent, went well and reached the bucket', () => {
    const good = { at: NOW, ok: true, offsite: 'ok' } as never;
    expect(healthy(good, NOW + STALE_MS - 1)).toBe(true);
    expect(healthy(good, NOW + STALE_MS)).toBe(false);
    expect(healthy({ at: NOW, ok: false, offsite: 'ok' } as never, NOW)).toBe(false);
    expect(healthy({ at: NOW, ok: false, offsite: 'off' } as never, NOW)).toBe(false);
    expect(healthy(null, NOW)).toBe(false);
  });

  it('drops the files of days before the window, by the day in their name', () => {
    expect(daysBefore('2026-12-08', 30)).toBe('2026-11-08');
    expect(expired(['events-2026-11-07.ndjson.gz', 'state-2026-11-08.ndjson.gz', 'status.json', 'state-x.ndjson.gz'], '2026-12-08', 30))
      .toEqual(['events-2026-11-07.ndjson.gz']);
  });
});

describe('a pass', () => {
  let root: string;
  let data: string;
  let backups: string;
  let s3: FakeS3;
  const lines: string[] = [];
  const log = (l: string): void => void lines.push(l);
  const put = (p: string, text: string, mtime = NOW - 3600_000): void => {
    mkdirSync(join(data, p, '..'), { recursive: true });
    writeFileSync(join(data, p), text);
    utimesSync(join(data, p), mtime / 1000, mtime / 1000);
  };
  const snapshotOf = (file: string): Array<Record<string, unknown>> =>
    gunzipSync(readFileSync(file)).toString('utf8').trim().split('\n').map((l) => JSON.parse(l));

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'backup-'));
    data = join(root, 'data');
    backups = join(root, 'backups');
    mkdirSync(data);
    s3 = await fakeS3();
    lines.length = 0;
    put('events-2026-10-01.ndjson', '{"old":1}\n');
    put('events-2026-12-06.ndjson', '{"e":6}\n');
    put('events-2026-12-07.ndjson', '{"e":7}\n');
    put('events-2026-12-08.ndjson', '{"today":1}\n');
    put('saves/0123456789abcdef01234567.json', '{"id":"a","save":"{}"}', at('2026-12-01T10:00:00Z'));
    put('saves/acct-gp-0123456789abcdef.json', '{"id":"a"}');
    put('saves/0123456789abcdef01234567.json.tmp', 'half');
    put('boards/stars.json', '{"entries":[]}');
    put('replays/x-1.json.gz', 'not backed up');
  });
  afterEach(async () => {
    await s3.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("gzips the finished days, snapshots the saves and boards, and sends both off-site", async () => {
    const status = await pass({ dataDir: data, backupDir: backups, store: new Bucket(s3.cfg), now: NOW, log });
    expect(status).toMatchObject({ ok: true, offsite: 'ok', day: '2026-12-08', state: 'state-2026-12-08.ndjson.gz', files: 3, errors: [] });
    expect(status.events).toEqual(['events-2026-12-06.ndjson.gz', 'events-2026-12-07.ndjson.gz']);
    expect(readdirSync(backups).sort()).toEqual(['events-2026-12-06.ndjson.gz', 'events-2026-12-07.ndjson.gz', 'state-2026-12-08.ndjson.gz', 'status.json']);
    expect(gunzipSync(readFileSync(join(backups, 'events-2026-12-07.ndjson.gz'))).toString()).toBe('{"e":7}\n');
    const snap = snapshotOf(join(backups, 'state-2026-12-08.ndjson.gz'));
    expect(snap.map((l) => l.path ?? 'end')).toEqual([
      'saves/0123456789abcdef01234567.json', 'saves/acct-gp-0123456789abcdef.json', 'boards/stars.json', 'end',
    ]);
    expect(snap[0]).toEqual({ path: 'saves/0123456789abcdef01234567.json', mtime: at('2026-12-01T10:00:00Z'), body: '{"id":"a","save":"{}"}' });
    expect(snap.at(-1)).toEqual({ end: true, files: 3 });
    expect([...s3.objects.keys()].sort()).toEqual(status.uploaded.map((n) => `potion-siege/${n}`).sort());
    expect(status.uploaded).toHaveLength(3);
    expect(readStatus(backups)).toEqual(status);
    expect(healthy(readStatus(backups), NOW + 60_000)).toBe(true);
    expect(lines.at(-1)).toBe('backup 2026-12-08: 2 event days, 3 save and board files, 3 sent off-site, 0 deleted there');
  });

  it('takes the purchase records (iap/) into the snapshot', async () => {
    put('iap/0123456789abcdef01234567.json', '{"orders":[]}');
    put('iap/orders.json', '{}');
    await pass({ dataDir: data, backupDir: backups, store: new Bucket(s3.cfg), now: NOW, log });
    const paths = snapshotOf(join(backups, 'state-2026-12-08.ndjson.gz')).map((l) => l.path ?? 'end');
    expect(paths.slice(-3)).toEqual(['iap/0123456789abcdef01234567.json', 'iap/orders.json', 'end']);
  });

  it("sends again what the bucket lacks or holds at another size, and today's snapshot", async () => {
    const store = new Bucket(s3.cfg);
    await pass({ dataDir: data, backupDir: backups, store, now: NOW, log });
    s3.objects.delete('potion-siege/events-2026-12-06.ndjson.gz');
    s3.objects.set('potion-siege/events-2026-12-07.ndjson.gz', Buffer.from('cut'));
    const again = await pass({ dataDir: data, backupDir: backups, store, now: NOW + 60_000, log });
    expect(again.events).toEqual([]);
    // today's snapshot was taken again, maybe at the same size: it goes again all the same
    expect(again.uploaded).toEqual(['events-2026-12-06.ndjson.gz', 'events-2026-12-07.ndjson.gz', 'state-2026-12-08.ndjson.gz']);
    expect(s3.objects.get('potion-siege/events-2026-12-07.ndjson.gz')).toEqual(readFileSync(join(backups, 'events-2026-12-07.ndjson.gz')));
    // a day on, yesterday's snapshot no longer changes and stays as sent
    const next = await pass({ dataDir: data, backupDir: backups, store, now: NOW + 86_400_000, log });
    expect(next.uploaded).toEqual(['events-2026-12-08.ndjson.gz', 'state-2026-12-09.ndjson.gz']);
  });

  it('drops what is past the window here and in the bucket, and parts a broken pass left', async () => {
    mkdirSync(backups);
    writeFileSync(join(backups, 'events-2026-11-01.ndjson.gz'), 'old');
    writeFileSync(join(backups, 'state-2026-12-07.ndjson.gz.part'), 'half');
    s3.objects.set('potion-siege/state-2026-11-07.ndjson.gz', Buffer.from('old'));
    s3.objects.set('potion-siege/state-2026-11-08.ndjson.gz', Buffer.from('kept'));
    s3.objects.set('elsewhere/state-2026-01-01.ndjson.gz', Buffer.from('not ours'));
    const status = await pass({ dataDir: data, backupDir: backups, store: new Bucket(s3.cfg), now: NOW, log });
    expect(status.deleted).toEqual(['state-2026-11-07.ndjson.gz']);
    expect(existsSync(join(backups, 'events-2026-11-01.ndjson.gz'))).toBe(false);
    expect(existsSync(join(backups, 'state-2026-12-07.ndjson.gz.part'))).toBe(false);
    expect(s3.objects.has('potion-siege/state-2026-11-08.ndjson.gz')).toBe(true);
    expect(s3.objects.has('elsewhere/state-2026-01-01.ndjson.gz')).toBe(true);
  });

  it('keeps the copies on this disk and says so when there is no bucket, and is not healthy', async () => {
    const status = await pass({ dataDir: data, backupDir: backups, store: null, now: NOW, log });
    expect(status).toMatchObject({ ok: false, offsite: 'off', files: 3 });
    expect(existsSync(join(backups, 'state-2026-12-08.ndjson.gz'))).toBe(true);
    expect(lines.join('\n')).toContain('no off-site bucket');
    expect(healthy(readStatus(backups), NOW)).toBe(false);
  });

  it('still writes the local copies when the bucket fails, and is not healthy', async () => {
    s3.breakIt();
    const status = await pass({ dataDir: data, backupDir: backups, store: new Bucket(s3.cfg), now: NOW, log });
    expect(status.ok).toBe(false);
    expect(status.offsite).toMatch(/^failed: GET potion-siege|^failed: GET ps-backup: 500/);
    expect(status.errors).toHaveLength(1);
    expect(status.events).toHaveLength(2);
    expect(existsSync(join(backups, 'state-2026-12-08.ndjson.gz'))).toBe(true);
    expect(healthy(readStatus(backups), NOW)).toBe(false);
  });

  it('snapshots an empty data folder as an end line alone', async () => {
    const empty = join(root, 'empty');
    mkdirSync(empty);
    const status = await pass({ dataDir: empty, backupDir: backups, store: null, now: NOW, log });
    expect(status.files).toBe(0);
    expect(snapshotOf(join(backups, 'state-2026-12-08.ndjson.gz'))).toEqual([{ end: true, files: 0 }]);
  });
});
