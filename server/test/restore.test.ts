// The restore drill (server/restore.mjs): a save copy and a leaderboard written the way the
// collector writes them, backed up by server/backup.mjs to a stand-in bucket, come back into an
// empty folder and read as they did; it never writes into the live folder.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pass } from '../backup.mjs';
import { Leaderboards } from '../leaderboard.mjs';
import { insideOf, parseArgs, pickSnapshot, restore, unpack } from '../restore.mjs';
import { Bucket } from '../s3.mjs';
import { SaveVault } from '../saveVault.mjs';
import { fakeS3, type FakeS3 } from './fakeS3';

const NOW = Date.parse('2026-12-08T03:00:00Z');
const ID = '0123456789abcdef01234567';
const TOKEN = '0123456789abcdef0123456789abcdef';
const ACCT = 'gp-0123456789abcdef';
// two stages cleared in three battles, five stars: a save scoresOf takes
const SAVE = JSON.stringify({ runs: 3, cleared: 2, stars: { normal: [3, 2], hard: [] } });

describe('the pieces', () => {
  it('knows the live folder and what lies inside it', () => {
    expect(insideOf('/data', '/data')).toBe(true);
    expect(insideOf('/data/x', '/data/')).toBe(true);
    expect(insideOf('/data2', '/data')).toBe(false);
    expect(insideOf('/tmp/drill', '/data')).toBe(false);
    // a name that starts with two dots is still inside; only a `..` step leads out
    expect(insideOf('/data/..drill', '/data')).toBe(true);
    expect(insideOf('/data/x/../../drill', '/data')).toBe(false);
    expect(insideOf('/', '/data')).toBe(false);
  });

  it("picks the day's snapshot, else the latest", () => {
    const names = ['state-2026-12-06.ndjson.gz', 'events-2026-12-09.ndjson.gz', 'state-2026-12-08.ndjson.gz', 'state-2026-12-07.ndjson.gz', 'status.json'];
    expect(pickSnapshot(names, null)).toBe('state-2026-12-08.ndjson.gz');
    expect(pickSnapshot(names, '2026-12-07')).toBe('state-2026-12-07.ndjson.gz');
    expect(pickSnapshot(names, '2026-12-01')).toBeNull();
    expect(pickSnapshot([], null)).toBeNull();
  });

  it('reads its arguments', () => {
    expect(parseArgs(['/tmp/d'])).toEqual({ dir: '/tmp/d', day: null, from: null });
    expect(parseArgs(['/tmp/d', '--day', '2026-12-07', '--from', '/backups'])).toEqual({ dir: '/tmp/d', day: '2026-12-07', from: '/backups' });
    expect(() => parseArgs([])).toThrow(/usage/);
    expect(() => parseArgs(['/tmp/d', '--day', 'yesterday'])).toThrow(/YYYY-MM-DD/);
    expect(() => parseArgs(['/tmp/d', '--from'])).toThrow(/folder/);
    expect(() => parseArgs(['/tmp/d', '/tmp/e'])).toThrow(/unknown argument/);
  });
});

describe('a restore', () => {
  let root: string;
  let data: string;
  let backups: string;
  let s3: FakeS3;
  const lines: string[] = [];
  const log = (l: string): void => void lines.push(l);
  const snap = (name: string, rows: unknown[]): string => {
    const file = join(root, name);
    writeFileSync(file, gzipSync(rows.map((r) => `${JSON.stringify(r)}\n`).join('')));
    return file;
  };

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'restore-'));
    data = join(root, 'data');
    backups = join(root, 'backups');
    s3 = await fakeS3();
    lines.length = 0;
    // a copy and its account, posted the way the collector posts them
    const vault = new SaveVault(join(data, 'saves'), () => {});
    expect(vault.put({ id: ID, token: TOKEN, acct: ACCT, save: SAVE }, NOW - 86_400_000, '203.0.113.9')).toBe('kept');
    expect(new Leaderboards(join(data, 'boards'), () => {}).post(ID, SAVE, NOW - 86_400_000, 'playgama')).toBe('posted');
    await pass({ dataDir: data, backupDir: backups, store: new Bucket(s3.cfg), now: NOW, log: () => {} });
  });
  afterEach(async () => {
    await s3.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('brings a save and a leaderboard back from the bucket into an empty folder', async () => {
    const dir = join(root, 'drill');
    const got = await restore({ dir, live: data, store: new Bucket(s3.cfg), log });
    expect(got).toMatchObject({ copies: 1, accounts: 1, served: 1, sample: { acct: ACCT, stars: 5, endless: 0 }, entries: { stars: 1, endless: 0 } });
    expect(got.top).toMatchObject({ rank: 1, score: 5 });
    // the restored copy is the device's own again, and keeps its time (the 14-month prune goes by it)
    expect(new SaveVault(join(dir, 'saves'), () => {}).saveOf(ID, TOKEN)).toBe(SAVE);
    expect(Math.floor(statSync(join(dir, 'saves', `${ID}.json`)).mtimeMs)).toBe(Math.floor(statSync(join(data, 'saves', `${ID}.json`)).mtimeMs));
    expect(readFileSync(join(dir, 'boards', 'stars.json'), 'utf8')).toBe(readFileSync(join(data, 'boards', 'stars.json'), 'utf8'));
    expect(existsSync(join(dir, '.state-2026-12-08.ndjson.gz'))).toBe(false);
    expect(lines[0]).toBe(`restore: state-2026-12-08.ndjson.gz from the bucket into ${dir}`);
    expect(lines.join('\n')).toContain('1 of them served a playable save');
  });

  it('takes a snapshot from a folder of backups too', async () => {
    const got = await restore({ dir: join(root, 'drill'), live: data, from: backups, day: '2026-12-08', log });
    expect(got.served).toBe(1);
    await expect(restore({ dir: join(root, 'drill2'), live: data, from: backups, day: '2026-12-01', log })).rejects.toThrow(/no snapshot 2026-12-01/);
  });

  it('never writes into the live folder, nor into a folder that holds anything', async () => {
    const store = new Bucket(s3.cfg);
    await expect(restore({ dir: data, live: data, store, log })).rejects.toThrow(/live data folder/);
    await expect(restore({ dir: join(data, 'saves'), live: data, store, log })).rejects.toThrow(/live data folder/);
    mkdirSync(join(root, 'full'));
    writeFileSync(join(root, 'full', 'x'), 'x');
    await expect(restore({ dir: join(root, 'full'), live: data, store, log })).rejects.toThrow(/not empty/);
    await expect(restore({ dir: join(root, 'none'), live: data, log })).rejects.toThrow(/no bucket/);
  });

  it('fails when the snapshot has no playable save or every board is empty', async () => {
    mkdirSync(join(root, 'b'));
    const name = 'b/state-2026-12-08.ndjson.gz';
    const row = (path: string): { path: string, mtime: number, body: string } => ({ path, mtime: NOW, body: readFileSync(join(data, path), 'utf8') });
    snap(name, [row('boards/stars.json'), { end: true, files: 1 }]);
    await expect(restore({ dir: join(root, 'd1'), live: data, from: join(root, 'b'), log }))
      .rejects.toThrow(/no account in the snapshot serves a playable save/);
    snap(name, [row(`saves/${ID}.json`), row(`saves/acct-${ACCT}.json`), { end: true, files: 2 }]);
    await expect(restore({ dir: join(root, 'd2'), live: data, from: join(root, 'b'), log })).rejects.toThrow(/every board in the snapshot is empty/);
  });

  it('refuses a snapshot cut off, miscounted, or naming a path outside saves/ and boards/', async () => {
    const body = { path: 'saves/a.json', mtime: NOW, body: '{}' };
    await expect(unpack(snap('cut.gz', [body]), join(root, 'u1'))).rejects.toThrow(/cut off: no end line after 1 files/);
    await expect(unpack(snap('count.gz', [body, { end: true, files: 2 }]), join(root, 'u2'))).rejects.toThrow(/counts 2 files, 1 came/);
    await expect(unpack(snap('after.gz', [{ end: true, files: 0 }, body]), join(root, 'u3'))).rejects.toThrow(/after the end line/);
    for (const path of ['../a.json', 'saves/../../a.json', 'replays/a.json', 'saves/a.sh', 'saves/sub/a.json', '/etc/a.json']) {
      await expect(unpack(snap('bad.gz', [{ ...body, path }, { end: true, files: 1 }]), join(root, 'u4'))).rejects.toThrow(/not a save or board file/);
    }
    expect(existsSync(join(root, 'a.json'))).toBe(false);
    expect(await unpack(snap('ok.gz', [body, { end: true, files: 1 }]), join(root, 'u5'))).toBe(1);
  });

  it('closes a snapshot it refused, so writing the same file again leaves nothing reading it', async () => {
    const strays: unknown[] = [];
    const stray = (e: unknown) => strays.push(e);
    process.on('uncaughtException', stray);
    try {
      // Random bodies, so the gzip stays big and the refused first line comes long before the file is read through.
      const rows = () => [
        { path: '../a.json', mtime: NOW, body: '{}' },
        ...Array.from({ length: 200 }, () => ({ path: 'saves/b.json', mtime: NOW, body: randomBytes(3072).toString('base64') })),
      ];
      for (let i = 0; i < 5; i++) {
        await expect(unpack(snap('again.gz', rows()), join(root, `a${i}`))).rejects.toThrow(/not a save or board file/);
      }
      await new Promise((r) => setTimeout(r, 50));
    } finally {
      process.off('uncaughtException', stray);
    }
    expect(strays).toEqual([]);
    writeFileSync(join(root, 'junk.gz'), 'not gzip\n');
    await expect(unpack(join(root, 'junk.gz'), join(root, 'j'))).rejects.toThrow(/incorrect header check/);
  });
});
