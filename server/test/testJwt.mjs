// RS256 tokens shaped like CrazyGames' user tokens, signed by a key made for the test
// (server/cgToken.mjs checks them). Node only; a plain module so the tests need no Node types.

import { generateKeyPairSync, sign } from 'node:crypto';

/** A JSON object as one base64url part of a token. @param {unknown} o @returns {string} */
export const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** A fresh key pair: its JWKS (under `kid`) and a signer of claims. */
export function jwtSigner(kid = 'ingame-auth') {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' });
  return {
    jwks: { keys: [{ ...jwk, kid, alg: 'RS256', use: 'sig' }] },
    /** @param {Record<string, unknown>} claims @param {Record<string, unknown>} [header] @returns {string} */
    sign(claims, header = {}) {
      const head = b64({ alg: 'RS256', typ: 'JWT', kid, ...header });
      const body = b64(claims);
      return `${head}.${body}.${sign('RSA-SHA256', Buffer.from(`${head}.${body}`), privateKey).toString('base64url')}`;
    },
  };
}
