// A stand-in S3 bucket on a local port for the off-site backup's tests (server/s3.mjs): it keeps
// objects in memory, answers ListObjectsV2 (two keys a page, so paging is exercised), PUT, GET
// and DELETE, and refuses any request whose SigV4 signature it does not compute the same.

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { authorization, type BucketConfig } from '../s3.mjs';

export const PAGE = 2;

export interface FakeS3 {
  cfg: BucketConfig;
  objects: Map<string, Buffer>;
  /** Every request as `METHOD path?query`. */
  log: string[];
  /** Makes every request after this one answer 500. */
  breakIt(): void;
  close(): Promise<void>;
}

const xml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function fakeS3(bucket = 'ps-backup'): Promise<FakeS3> {
  const objects = new Map<string, Buffer>();
  const log: string[] = [];
  let broken = false;
  const cred = { accessKeyId: 'AKTEST', secretAccessKey: 'secret/test+key', region: 'auto' };
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const url = new URL(req.url ?? '/', 'http://x');
      log.push(`${req.method} ${url.pathname}${url.search}`);
      const answer = (status: number, body = ''): void => {
        res.writeHead(status, { 'content-type': 'application/xml' });
        res.end(body);
      };
      if (broken) return answer(500, '<Error><Code>InternalError</Code></Error>');
      const given = String(req.headers.authorization ?? '');
      const signed = /SignedHeaders=([^,]+)/.exec(given)?.[1].split(';') ?? [];
      const headers = Object.fromEntries(signed.map((h) => [h, String(req.headers[h] ?? '')]));
      const query = Object.fromEntries(url.searchParams);
      const path = req.url?.split('?')[0] ?? '/';
      if (!signed.includes('host') || given !== authorization({ method: req.method ?? '', path, query, headers }, cred)) {
        return answer(403, '<Error><Code>SignatureDoesNotMatch</Code></Error>');
      }
      const [, b, ...rest] = path.split('/');
      if (b !== bucket) return answer(404, '<Error><Code>NoSuchBucket</Code></Error>');
      const key = rest.map(decodeURIComponent).join('/');
      if (req.method === 'GET' && !key) {
        const prefix = query.prefix ?? '';
        const all = [...objects.keys()].filter((k) => k.startsWith(prefix)).sort();
        const from = Number(query['continuation-token'] ?? 0);
        const page = all.slice(from, from + PAGE);
        const more = from + PAGE < all.length;
        const contents = page.map((k) => `<Contents><Key>${xml(k)}</Key><Size>${objects.get(k)?.length}</Size></Contents>`).join('');
        const next = more ? `<NextContinuationToken>${from + PAGE}</NextContinuationToken>` : '';
        return answer(200, `<ListBucketResult><IsTruncated>${more}</IsTruncated>${contents}${next}</ListBucketResult>`);
      }
      if (req.method === 'PUT') {
        objects.set(key, Buffer.concat(chunks));
        return answer(200);
      }
      if (req.method === 'GET') {
        const body = objects.get(key);
        if (!body) return answer(404, '<Error><Code>NoSuchKey</Code></Error>');
        res.writeHead(200, { 'content-length': body.length });
        return void res.end(body);
      }
      if (req.method === 'DELETE') {
        objects.delete(key);
        return answer(204);
      }
      return answer(405);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    cfg: { endpoint: `http://127.0.0.1:${port}`, bucket, ...cred },
    objects,
    log,
    breakIt: () => {
      broken = true;
    },
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
