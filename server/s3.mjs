// A small S3 client for the off-site backups (server/backup.mjs, server/restore.mjs): list, put,
// get and delete in one bucket, signed with AWS Signature Version 4, over node:https alone (the
// image has no dependencies). Made for Cloudflare R2 (region `auto`, path-style
// https://<account>.r2.cloudflarestorage.com/<bucket>/<key>) and any S3 that takes the same.
// Bodies stream from and to files, so a big snapshot never sits in the backup container's memory;
// they are sent unsigned (`UNSIGNED-PAYLOAD`, over TLS) with their length.
//
// The bucket's credentials come from the box's .env through the compose file
// (PS_R2_ACCOUNT_ID, PS_R2_ACCESS_KEY_ID, PS_R2_SECRET_ACCESS_KEY, PS_R2_BUCKET; server/README.md
// "Backups"); PS_R2_ENDPOINT points it elsewhere (the tests' stand-in server).

import { createHash, createHmac } from 'node:crypto';
import { createReadStream, createWriteStream, renameSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { pipeline } from 'node:stream/promises';

/** @typedef {{ endpoint: string, bucket: string, accessKeyId: string, secretAccessKey: string, region: string }} BucketConfig */
/** @typedef {{ key: string, size: number }} BucketObject */

export const UNSIGNED = 'UNSIGNED-PAYLOAD';
/** How long one request may take before it is given up, in ms. */
export const TIMEOUT_MS = 120_000;

/** The bucket the environment names, or null when any of its four values is missing.
 *  @param {Record<string, string | undefined>} env */
export function bucketFromEnv(env) {
  const { PS_R2_ACCOUNT_ID: account, PS_R2_ACCESS_KEY_ID: accessKeyId, PS_R2_SECRET_ACCESS_KEY: secretAccessKey, PS_R2_BUCKET: bucket } = env;
  const endpoint = env.PS_R2_ENDPOINT || (account ? `https://${account}.r2.cloudflarestorage.com` : '');
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) return null;
  return { endpoint: endpoint.replace(/\/+$/, ''), bucket, accessKeyId, secretAccessKey, region: env.PS_R2_REGION || 'auto' };
}

/** RFC 3986 percent-encoding, as SigV4 wants it (encodeURIComponent leaves !'()* alone).
 *  @param {string} s */
export function uriEncode(s) {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** @param {string | Buffer} data */
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
/** @param {string | Buffer} key @param {string} data */
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

/** The Authorization header of one request (AWS Signature Version 4). `path` is already
 *  encoded; `query` maps names to raw values; `headers` (lower-case names) are all signed and must
 *  hold host, x-amz-date and x-amz-content-sha256.
 *  @param {{ method: string, path: string, query?: Record<string, string>, headers: Record<string, string> }} req
 *  @param {{ accessKeyId: string, secretAccessKey: string, region: string }} cred */
export function authorization(req, cred) {
  const amzDate = req.headers['x-amz-date'];
  const date = amzDate.slice(0, 8);
  const query = Object.entries(req.query ?? {}).map(([k, v]) => [uriEncode(k), uriEncode(v)]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const names = Object.keys(req.headers).sort();
  const canonical = [
    req.method,
    req.path,
    query.map(([k, v]) => `${k}=${v}`).join('&'),
    ...names.map((n) => `${n}:${req.headers[n].trim().replace(/\s+/g, ' ')}`),
    '',
    names.join(';'),
    req.headers['x-amz-content-sha256'],
  ].join('\n');
  const scope = `${date}/${cred.region}/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n');
  const key = hmac(hmac(hmac(hmac(`AWS4${cred.secretAccessKey}`, date), cred.region), 's3'), 'aws4_request');
  const signature = createHmac('sha256', key).update(toSign).digest('hex');
  return `AWS4-HMAC-SHA256 Credential=${cred.accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`;
}

/** `20261208T030000Z` for `ms`. @param {number} ms */
export function amzDateOf(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** The keys and sizes in one ListObjectsV2 answer, and the token of the next page. An entry
 *  without its key or size throws: taken as size NaN it would be sent again every night.
 *  @param {string} xml */
export function parseList(xml) {
  /** @type {BucketObject[]} */
  const objects = [];
  for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const key = /<Key>([\s\S]*?)<\/Key>/.exec(m[1])?.[1];
    const size = /<Size>(\d+)<\/Size>/.exec(m[1])?.[1];
    if (key === undefined || size === undefined) throw new Error(`a listing entry without its key or size: ${m[1].slice(0, 120)}`);
    objects.push({ key: unescapeXml(key), size: Number(size) });
  }
  const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
  const next = /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml)?.[1];
  return { objects, next: truncated && next ? unescapeXml(next) : null };
}

/** @param {string} s */
function unescapeXml(s) {
  return s.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[/** @type {'lt'} */ (e)]);
}

export class Bucket {
  /** @param {BucketConfig} cfg @param {() => number} [now] */
  constructor(cfg, now = Date.now) {
    this.cfg = cfg;
    this.now = now;
  }

  /** Every object whose key starts with `prefix`. @param {string} prefix */
  async list(prefix) {
    /** @type {BucketObject[]} */
    const all = [];
    /** @type {string | null} */
    let token = null;
    do {
      /** @type {Record<string, string>} */
      const query = { 'list-type': '2', prefix };
      if (token) query['continuation-token'] = token;
      const page = parseList(await this.text('GET', '', query));
      all.push(...page.objects);
      token = page.next;
    } while (token);
    return all;
  }

  /** Uploads `file` as `key`. @param {string} key @param {string} file */
  async put(key, file) {
    const size = statSync(file).size;
    await this.send('PUT', key, {}, { 'content-length': String(size) }, (req) => pipeline(createReadStream(file), req));
  }

  /** Downloads `key` into `file` (through `<file>.part`, so a broken download leaves no file).
   *  @param {string} key @param {string} file */
  async get(key, file) {
    const part = `${file}.part`;
    try {
      await this.send('GET', key, {}, {}, null, (res) => pipeline(res, createWriteStream(part)));
      renameSync(part, file);
    } finally {
      rmSync(part, { force: true });
    }
  }

  /** @param {string} key */
  async delete(key) {
    await this.text('DELETE', key, {});
  }

  /** One request answered with a short text body. @param {string} method @param {string} key @param {Record<string, string>} query */
  async text(method, key, query) {
    let body = '';
    await this.send(method, key, query, {}, null, async (res) => {
      res.setEncoding('utf8');
      for await (const chunk of res) body += chunk;
    });
    return body;
  }

  /** Signs and sends one request; `write` streams its body (else it has none), `read` takes a 2xx
   *  answer's body. Anything else than 2xx rejects with the status and the start of the answer.
   *  @param {string} method @param {string} key @param {Record<string, string>} query @param {Record<string, string>} extra
   *  @param {((req: http.ClientRequest) => Promise<unknown>) | null} write
   *  @param {(res: http.IncomingMessage) => Promise<unknown>} [read] */
  send(method, key, query, extra, write, read) {
    const { endpoint, bucket } = this.cfg;
    const url = new URL(endpoint);
    const path = `${url.pathname.replace(/\/+$/, '')}/${uriEncode(bucket)}${key ? `/${key.split('/').map(uriEncode).join('/')}` : ''}`;
    /** @type {Record<string, string>} */
    const headers = { host: url.host, 'x-amz-date': amzDateOf(this.now()), 'x-amz-content-sha256': UNSIGNED, ...extra };
    headers.authorization = authorization({ method, path, query, headers }, this.cfg);
    const search = Object.entries(query).map(([k, v]) => `${uriEncode(k)}=${uriEncode(v)}`).join('&');
    const lib = url.protocol === 'http:' ? http : https;
    return new Promise((resolve, reject) => {
      const req = lib.request({ method, hostname: url.hostname, port: url.port, path: search ? `${path}?${search}` : path, headers, timeout: TIMEOUT_MS });
      req.on('timeout', () => req.destroy(new Error(`${method} ${key || bucket}: no answer in ${TIMEOUT_MS / 1000} s`)));
      req.on('error', reject);
      req.on('response', (res) => {
        const status = res.statusCode ?? 0;
        if (status < 200 || status >= 300) {
          let text = '';
          res.setEncoding('utf8');
          res.on('data', (c) => { if (text.length < 300) text += c; });
          res.on('end', () => reject(new Error(`${method} ${key || bucket}: ${status} ${text.replace(/\s+/g, ' ').slice(0, 300)}`)));
          res.on('error', reject);
          return;
        }
        (read ? read(res) : (res.resume(), Promise.resolve())).then(resolve, reject);
      });
      if (write) write(req).catch((err) => req.destroy(err));
      else req.end();
    });
  }
}
