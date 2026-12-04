// CrazyGames' user token as the collector checks it (scripts/cgToken.mjs): signed by a portal key,
// unexpired, made for our game, and naming the account whose hash the game itself works out.

import { describe, expect, it, vi } from 'vitest';
import { accountHash, CgTokens, REFETCH_MS } from '../../scripts/cgToken.mjs';
import { accountOwner } from '../save/saveCopies';
import { b64, jwtSigner } from './testJwt.mjs';

const NOW = 1_800_000_000_000;
const GAME = '4242';
const signer = jwtSigner();
const claims = (over: Record<string, unknown> = {}) => ({ userId: 'u-1', gameId: GAME, username: 'brewer', iat: NOW / 1000 - 60, exp: NOW / 1000 + 3600, ...over });

function tokens(opts: { gameId?: string; jwks?: unknown; now?: () => number } = {}) {
  const fetchKeys = vi.fn(async () => opts.jwks ?? signer.jwks);
  const log = vi.fn();
  return { t: new CgTokens({ gameId: opts.gameId ?? GAME, fetchKeys, now: opts.now ?? (() => NOW), log }), fetchKeys, log };
}

describe('CrazyGames tokens', () => {
  it("hashes an account as the game does", () => {
    for (const id of ['u-1', 'ÄÖü-7', '']) expect(`cg:${accountHash(id)}`).toBe(accountOwner(id, 'cg'));
  });

  it('takes a token the portal signed for our game, and proves its account alone', async () => {
    const { t, fetchKeys } = tokens();
    const token = signer.sign(claims());
    expect(await t.userOf(token)).toBe('u-1');
    expect(await t.proves(token, `cg-${accountHash('u-1')}`)).toBe(true);
    expect(await t.proves(token, `cg-${accountHash('u-2')}`)).toBe(false);
    expect(await t.proves(token, `pg-${accountHash('u-1')}`)).toBe(false);
    expect(await t.proves(token, undefined)).toBe(false);
    // the keys are fetched once
    await t.userOf(token);
    expect(fetchKeys).toHaveBeenCalledTimes(1);
  });

  it("refuses expired tokens, another game's, other keys' and broken ones", async () => {
    const { t } = tokens();
    const other = jwtSigner();
    const good = signer.sign(claims());
    const [head, body] = good.split('.');
    const bad = [
      signer.sign(claims({ exp: NOW / 1000 })),
      signer.sign(claims({ exp: 'later' })),
      signer.sign(claims({ gameId: '1' })),
      signer.sign(claims({ userId: 7 })),
      signer.sign(claims({ userId: '' })),
      signer.sign(claims(), { alg: 'HS256' }),
      signer.sign(claims(), { kid: 5 }),
      other.sign(claims()),
      `${head}.${b64(claims({ userId: 'u-2' }))}.${good.split('.')[2]}`,
      `${head}.${body}`,
      `${good}.x`,
      'a.%%%.b',
      'x'.repeat(5000),
      5,
      null,
    ];
    for (const token of bad) expect(await t.userOf(token), String(token).slice(0, 40)).toBeNull();
  });

  it('takes no token while our game id is not set', async () => {
    const { t, fetchKeys } = tokens({ gameId: '' });
    expect(await t.userOf(signer.sign(claims()))).toBeNull();
    expect(fetchKeys).not.toHaveBeenCalled();
  });

  it('fetches the keys again for a new key id, at most once a minute, and keeps them when the fetch fails', async () => {
    let now = NOW;
    const { t, fetchKeys, log } = tokens({ now: () => now });
    expect(await t.userOf(signer.sign(claims()))).toBe('u-1');
    const rotated = jwtSigner('ingame-auth-2');
    fetchKeys.mockImplementation(async () => rotated.jwks);
    expect(await t.userOf(rotated.sign(claims()))).toBeNull();
    expect(fetchKeys).toHaveBeenCalledTimes(1);
    now += REFETCH_MS;
    expect(await t.userOf(rotated.sign(claims({ exp: now / 1000 + 60 })))).toBe('u-1');
    expect(fetchKeys).toHaveBeenCalledTimes(2);
    // a failed or empty fetch keeps the keys there are
    now += REFETCH_MS;
    fetchKeys.mockImplementation(async () => Promise.reject(new Error('offline')));
    expect(await t.userOf(signer.sign(claims({ exp: now / 1000 + 60 })))).toBeNull();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('could not fetch the CrazyGames keys'));
    expect(await t.userOf(rotated.sign(claims({ exp: now / 1000 + 60 })))).toBe('u-1');
    now += REFETCH_MS;
    fetchKeys.mockImplementation(async () => ({ keys: [{ kty: 'EC', kid: 'x' }, null] }));
    expect(await t.userOf(signer.sign(claims({ exp: now / 1000 + 60 })))).toBeNull();
    expect(await t.userOf(rotated.sign(claims({ exp: now / 1000 + 60 })))).toBe('u-1');
  });
});
