// CrazyGames' signed user token, checked on the collector (POST /s and POST /s/get,
// server/collector.mjs), so a request that brings one may read and take over its CrazyGames
// account's save copy from any device. The token is a JWT the portal signs with RS256 (its keys at
// JWKS_URL, fetched when a token names a key not seen yet, at most once a minute); it is good for
// an hour and names the game it was made for, which must be ours (CG_GAME_ID; until that is set no
// token is taken). The account's hash is the game's own (src/save/saveCopies.ts accountOwner): the
// collector works it out from the token's userId, never from the request.

import { createPublicKey, verify } from 'node:crypto';

/** Our game's id on CrazyGames (the developer portal's game page). Empty: no token is taken. */
export const CG_GAME_ID = '';
export const JWKS_URL = 'https://userportal.crazygames.com/.well-known/jwks.json';
/** Keys are fetched again for an unknown key id at most this often. */
export const REFETCH_MS = 60_000;
/** A token longer than this is not one. */
export const MAX_TOKEN = 4096;

/** The 16 hex digits of src/save/saveCopies.ts accountOwner (cyrb53, both lanes). @param {string} id @returns {string} */
export function accountHash(id) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < id.length; i++) {
    const c = id.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

/** @param {string} s @returns {any} */
const part = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

/** @returns {Promise<unknown>} */
async function fetchJwks() {
  const res = await fetch(JWKS_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  return res.json();
}

export class CgTokens {
  /**
   * `fetchKeys` resolves to a JWKS ({ keys: [{ kid, kty, n, e }] }).
   * @param {{ gameId?: string, fetchKeys?: () => Promise<unknown>, now?: () => number, log?: (line: string) => void }} [o]
   */
  constructor({ gameId = CG_GAME_ID, fetchKeys = fetchJwks, now = Date.now, log = console.log } = {}) {
    this.gameId = gameId;
    this.fetchKeys = fetchKeys;
    this.now = now;
    this.log = log;
    /** kid → public key @type {Map<string, import('node:crypto').KeyObject>} */
    this.keys = new Map();
    this.fetchedAt = -Infinity;
  }

  /** @param {string} kid */
  async keyOf(kid) {
    if (!this.keys.has(kid) && this.now() - this.fetchedAt >= REFETCH_MS) {
      this.fetchedAt = this.now();
      try {
        const set = /** @type {{ keys?: unknown } | null} */ (await this.fetchKeys());
        const keys = new Map();
        for (const jwk of Array.isArray(set?.keys) ? set.keys : []) {
          if (jwk?.kty !== 'RSA' || typeof jwk.kid !== 'string') continue;
          keys.set(jwk.kid, createPublicKey({ key: { kty: 'RSA', n: jwk.n, e: jwk.e }, format: 'jwk' }));
        }
        if (keys.size) this.keys = keys;
      } catch (err) {
        this.log(`collector: could not fetch the CrazyGames keys: ${err}`);
      }
    }
    return this.keys.get(kid) ?? null;
  }

  /** The CrazyGames user id a valid token of our game names, else null (never throws). @param {unknown} token @returns {Promise<string | null>} */
  async userOf(token) {
    if (!this.gameId || typeof token !== 'string' || token.length > MAX_TOKEN) return null;
    const [head, body, sig, ...rest] = token.split('.');
    if (!head || !body || !sig || rest.length) return null;
    try {
      const header = part(head);
      if (header?.alg !== 'RS256' || typeof header.kid !== 'string') return null;
      const key = await this.keyOf(header.kid);
      if (!key || !verify('RSA-SHA256', Buffer.from(`${head}.${body}`), key, Buffer.from(sig, 'base64url'))) return null;
      const claims = part(body);
      if (!Number.isFinite(claims?.exp) || claims.exp * 1000 <= this.now()) return null;
      if (String(claims.gameId) !== this.gameId) return null;
      return typeof claims.userId === 'string' && claims.userId !== '' ? claims.userId : null;
    } catch {
      return null;
    }
  }

  /** Whether `token` is a valid token of the CrazyGames account `acct` ('cg-<hash>'). @param {unknown} token @param {unknown} acct */
  async proves(token, acct) {
    if (typeof acct !== 'string' || !acct.startsWith('cg-')) return false;
    const user = await this.userOf(token);
    return user !== null && `cg-${accountHash(user)}` === acct;
  }
}
