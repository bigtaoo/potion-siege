// The off-site backup's S3 client (server/s3.mjs): its signature against AWS's published
// examples, and list/put/get/delete against a stand-in bucket that checks every signature.

import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { amzDateOf, authorization, Bucket, bucketFromEnv, parseList, uriEncode } from '../s3.mjs';
import { fakeS3, PAGE, type FakeS3 } from './fakeS3';

const EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
// AWS's example credentials (docs: "Signature Calculations for the Authorization Header")
const AWS = { accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1' };

describe('SigV4', () => {
  it("signs AWS's GET Object example", () => {
    const headers = { host: 'examplebucket.s3.amazonaws.com', range: 'bytes=0-9', 'x-amz-content-sha256': EMPTY, 'x-amz-date': '20130524T000000Z' };
    expect(authorization({ method: 'GET', path: '/test.txt', headers }, AWS)).toBe(
      'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, ' +
        'Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
    );
  });

  it("signs AWS's list example, its query sorted", () => {
    const headers = { host: 'examplebucket.s3.amazonaws.com', 'x-amz-content-sha256': EMPTY, 'x-amz-date': '20130524T000000Z' };
    expect(authorization({ method: 'GET', path: '/', query: { prefix: 'J', 'max-keys': '2' }, headers }, AWS)).toContain(
      'Signature=34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7',
    );
  });

  it('encodes as RFC 3986 and dates as AWS does', () => {
    expect(uriEncode("a b/c!'()*~._-")).toBe('a%20b%2Fc%21%27%28%29%2A~._-');
    expect(amzDateOf(Date.UTC(2026, 11, 8, 3, 0, 5, 123))).toBe('20261208T030005Z');
  });
});

describe('the bucket from the environment', () => {
  const full = { PS_R2_ACCOUNT_ID: 'acc', PS_R2_ACCESS_KEY_ID: 'k', PS_R2_SECRET_ACCESS_KEY: 's', PS_R2_BUCKET: 'b' };
  it("is R2's endpoint for the account, region auto", () => {
    expect(bucketFromEnv(full)).toEqual({
      endpoint: 'https://acc.r2.cloudflarestorage.com', bucket: 'b', accessKeyId: 'k', secretAccessKey: 's', region: 'auto',
    });
    expect(bucketFromEnv({ ...full, PS_R2_ENDPOINT: 'http://127.0.0.1:9/', PS_R2_REGION: 'eu' }))
      .toMatchObject({ endpoint: 'http://127.0.0.1:9', region: 'eu' });
  });
  it('is none while any value is missing or empty', () => {
    expect(bucketFromEnv({})).toBeNull();
    for (const k of Object.keys(full)) expect(bucketFromEnv({ ...full, [k]: '' })).toBeNull();
  });
});

describe('a list answer', () => {
  it('gives the keys, sizes and the next page', () => {
    const page = parseList(
      '<ListBucketResult><IsTruncated>true</IsTruncated><Contents><Key>a&amp;b</Key><Size>3</Size></Contents>' +
        '<Contents><Key>c</Key><Size>0</Size></Contents><NextContinuationToken>t&lt;1</NextContinuationToken></ListBucketResult>',
    );
    expect(page).toEqual({ objects: [{ key: 'a&b', size: 3 }, { key: 'c', size: 0 }], next: 't<1' });
    expect(parseList('<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>')).toEqual({ objects: [], next: null });
  });

  it('throws on an entry without its size or key, which would otherwise go again every night', () => {
    expect(() => parseList('<ListBucketResult><Contents><Key>a</Key></Contents></ListBucketResult>')).toThrow(/without its key or size/);
    expect(() => parseList('<ListBucketResult><Contents><Size>1</Size></Contents></ListBucketResult>')).toThrow(/without its key or size/);
  });
});

describe('a bucket', () => {
  let s3: FakeS3;
  let dir: string;
  beforeEach(async () => {
    s3 = await fakeS3();
    dir = mkdtempSync(join(tmpdir(), 's3-'));
  });
  afterEach(async () => {
    await s3.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('puts, lists through every page, gets and deletes', async () => {
    const bucket = new Bucket(s3.cfg);
    const names = ['potion-siege/a b.gz', 'potion-siege/b.gz', 'potion-siege/c.gz', 'other/d.gz'];
    for (const [i, n] of names.entries()) {
      writeFileSync(join(dir, 'f'), 'x'.repeat(i + 1));
      await bucket.put(n, join(dir, 'f'));
    }
    expect(s3.objects.get('potion-siege/a b.gz')?.toString()).toBe('x');
    const listed = await bucket.list('potion-siege/');
    expect(listed).toEqual([{ key: 'potion-siege/a b.gz', size: 1 }, { key: 'potion-siege/b.gz', size: 2 }, { key: 'potion-siege/c.gz', size: 3 }]);
    expect(s3.log.filter((l) => l.startsWith('GET /ps-backup?')).length).toBe(Math.ceil(3 / PAGE));
    await bucket.get('potion-siege/c.gz', join(dir, 'got'));
    expect(readFileSync(join(dir, 'got'), 'utf8')).toBe('xxx');
    await bucket.delete('potion-siege/b.gz');
    expect([...s3.objects.keys()].sort()).toEqual(['other/d.gz', 'potion-siege/a b.gz', 'potion-siege/c.gz']);
  });

  it('rejects with the status, and leaves no file, when the object is missing or the key is wrong', async () => {
    await expect(new Bucket(s3.cfg).get('nope', join(dir, 'got'))).rejects.toThrow(/GET nope: 404 .*NoSuchKey/);
    expect(existsSync(join(dir, 'got'))).toBe(false);
    expect(existsSync(join(dir, 'got.part'))).toBe(false);
    await expect(new Bucket({ ...s3.cfg, secretAccessKey: 'wrong' }).list('')).rejects.toThrow(/403 .*SignatureDoesNotMatch/);
  });

  it('rejects when the bucket cannot be reached', async () => {
    await s3.close();
    writeFileSync(join(dir, 'f'), 'x');
    await expect(new Bucket(s3.cfg).put('k', join(dir, 'f'))).rejects.toThrow();
    s3 = await fakeS3();
  });
});
