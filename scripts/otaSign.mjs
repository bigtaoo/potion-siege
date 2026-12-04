// Seals an iOS hot update (ota-ios.yml) so that only we can publish one: once the shell carries
// our public key (OTA_PUBLIC_KEY in capacitor.config.ts), Capgo's updater (8.52, "encryption v2")
// takes a bundle only when
//   - its zip is AES-128-CBC encrypted, and the manifest's `sessionKey` is
//     `<iv base64>:<the AES key, RSA-encrypted with our private key, base64>`;
//   - its `checksum` is the sha256 of the plain zip, RSA-encrypted with our private key (256
//     bytes, hex). The shell opens both with the public key and refuses a bundle whose sum differs.
// "RSA-encrypted with the private key" is a PKCS#1 v1.5 signature without a digest (Node's
// privateEncrypt); the shell's public key undoes it. Whoever gets at the OTA host or the manifest
// can still serve an old sealed bundle, but cannot make a new one without the private key, which
// lives only in the OTA_PRIVATE_KEY secret of ota-ios.yml. A shell without the key takes a plain
// zip with its sha256 (the old way), so a shell built before the key keeps updating until the next.
//
//   OTA_PRIVATE_KEY=… node scripts/otaSign.mjs seal <zip> [capacitor.config.ts]
//       seals <zip> in place for the config's key; prints the manifest's checksum (and sessionKey)
//   node scripts/otaSign.mjs check <zip> <manifest.json> [capacitor.config.ts]
//       opens a published zip the way the shell will; exit 1 when it would refuse it

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAD = crypto.constants.RSA_PKCS1_PADDING;
const sha256 = (data) => crypto.createHash('sha256').update(data).digest();

/** The PEM in `const OTA_PUBLIC_KEY = `…`;` of capacitor.config.ts' source, or '' when none. */
export function configKey(source) {
  const m = /\bconst OTA_PUBLIC_KEY = `([^`]*)`;/.exec(source);
  if (!m) throw new Error('capacitor.config.ts has no `const OTA_PUBLIC_KEY = `…`;`');
  return m[1].trim();
}

/** Whether `privatePem` is the private half of `publicPem`. */
export function sameKey(privatePem, publicPem) {
  const a = crypto.createPublicKey(privatePem).export({ type: 'pkcs1', format: 'der' });
  const b = crypto.createPublicKey(publicPem).export({ type: 'pkcs1', format: 'der' });
  return a.equals(b);
}

/** `zip` encrypted, with the manifest fields the shell checks it by. */
export function signBundle(zip, privatePem) {
  const key = crypto.randomBytes(16);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
  const data = Buffer.concat([cipher.update(zip), cipher.final()]);
  const sealed = (bytes) => crypto.privateEncrypt({ key: privatePem, padding: PAD }, bytes);
  return {
    data,
    checksum: sealed(sha256(zip)).toString('hex'),
    sessionKey: `${iv.toString('base64')}:${sealed(key).toString('base64')}`,
  };
}

/** What the shell does with a download when it has `publicPem`: the plain zip, or a throw. */
export function openBundle(data, { checksum, sessionKey }, publicPem) {
  const [ivB64, keyB64] = String(sessionKey ?? '').split(':');
  const iv = Buffer.from(ivB64 ?? '', 'base64');
  if (iv.length !== 16 || !keyB64) throw new Error('no session key');
  const open = (b) => crypto.publicDecrypt({ key: publicPem, padding: PAD }, b);
  const key = open(Buffer.from(keyB64, 'base64'));
  if (key.length !== 16) throw new Error('the session key is not 16 bytes');
  const sum = Buffer.from(/^[0-9a-f]+$/i.test(checksum ?? '') ? checksum : '', 'hex');
  if (sum.length !== 256) throw new Error('the checksum is not sealed (256 bytes)');
  const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
  const zip = Buffer.concat([decipher.update(data), decipher.final()]);
  if (!open(sum).equals(sha256(zip))) throw new Error('the checksum does not match');
  return zip;
}

/**
 * For the workflow: `zip` as it is published and its manifest fields. Sealed when the config has a
 * key (then the private key must be its other half); plain with its sha256 when it has none.
 */
export function sealFor(zip, configSource, privatePem) {
  const publicPem = configKey(configSource);
  if (!publicPem) return { data: zip, fields: { checksum: sha256(zip).toString('hex') }, sealed: false };
  if (!privatePem) throw new Error('the shell has a public key: set the OTA_PRIVATE_KEY secret');
  if (!sameKey(privatePem, publicPem)) throw new Error('OTA_PRIVATE_KEY is not the private half of OTA_PUBLIC_KEY');
  const { data, checksum, sessionKey } = signBundle(zip, privatePem);
  return { data, fields: { checksum, sessionKey }, sealed: true };
}

/** For the workflow: throws unless the shell built from `configSource` takes `data` by `manifest`. */
export function checkFor(data, manifest, configSource) {
  const publicPem = configKey(configSource);
  if (publicPem) return void openBundle(data, manifest, publicPem);
  if (sha256(data).toString('hex') !== manifest.checksum) throw new Error('the sha256 does not match');
}

function main([cmd, zipPath, ...rest]) {
  if (cmd === 'seal') {
    const config = fs.readFileSync(rest[0] ?? 'capacitor.config.ts', 'utf8');
    const out = sealFor(fs.readFileSync(zipPath), config, process.env.OTA_PRIVATE_KEY || undefined);
    fs.writeFileSync(zipPath, out.data);
    console.error(out.sealed ? 'sealed for the shell\'s public key' : 'plain: the shell carries no public key (OTA_PUBLIC_KEY)');
    console.log(JSON.stringify(out.fields));
  } else if (cmd === 'check') {
    const manifest = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
    checkFor(fs.readFileSync(zipPath), manifest, fs.readFileSync(rest[1] ?? 'capacitor.config.ts', 'utf8'));
    console.error(`${zipPath} opens as the shell will open it`);
  } else {
    throw new Error('usage: otaSign.mjs seal <zip> [config] | check <zip> <manifest> [config]');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(`otaSign: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  }
}
