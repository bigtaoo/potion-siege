// A throwaway RSA-2048 key pair for the OTA sealing tests (otaSign.test.ts), made fresh in memory
// on each run and never written anywhere: the real private key lives only in a GitHub secret.

import crypto from 'node:crypto';

/** { publicPem (PKCS#1, as the shell takes it), privatePem }. */
export function testKeys() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'pkcs1', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  });
  return { publicPem: publicKey, privatePem: privateKey };
}

/** `bytes` with one bit flipped at `at`. */
export function flip(bytes, at) {
  const out = Uint8Array.from(bytes);
  out[at] ^= 1;
  return out;
}
