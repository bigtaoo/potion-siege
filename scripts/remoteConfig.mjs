// The owner's tool for the remote config (server/remoteKeys.mjs has the rules, server/README.md
// the steps). The private key never enters the repository: keygen refuses a folder inside it.
//
//   node scripts/remoteConfig.mjs keygen <folder outside the repo>
//       makes a P-256 key pair: remote-private.jwk (kept there, owner-only) and remote-public.jwk;
//       prints the public key for REMOTE_PUBLIC_KEY in src/remote/publicKey.ts
//   node scripts/remoteConfig.mjs sign <table.json> <remote-private.jwk> [remote.json]
//       checks the table against the allow-list and writes the signed envelope (refuses a table
//       with any error)
//   node scripts/remoteConfig.mjs verify <remote.json> [public.jwk]
//       checks an envelope as the game will (default key: the one in src/remote/publicKey.ts)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanTable, KEY_ALGO, openEnvelope, SIGN_ALGO, verifyEnvelope } from '../server/remoteKeys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { subtle } = globalThis.crypto;

/** A new key pair as JWKs. */
export async function generateKeys() {
  const pair = await subtle.generateKey(KEY_ALGO, true, ['sign', 'verify']);
  const privateJwk = await subtle.exportKey('jwk', pair.privateKey);
  const { kty, crv, x, y } = await subtle.exportKey('jwk', pair.publicKey);
  return { privateJwk, publicJwk: { kty, crv, x, y } };
}

/** The signed envelope of `raw`, or a throw listing what the rules refuse in it. */
export async function signTable(raw, privateJwk) {
  const { table, errors } = cleanTable(raw);
  if (errors.length) throw new Error(`the table is refused:\n  ${errors.join('\n  ')}`);
  const body = JSON.stringify(table);
  const key = await subtle.importKey('jwk', privateJwk, KEY_ALGO, false, ['sign']);
  const sig = new Uint8Array(await subtle.sign(SIGN_ALGO, key, new TextEncoder().encode(body)));
  return { body, sig: btoa(String.fromCharCode(...sig)) };
}

/** What is wrong with an envelope's text for `publicJwk` (none: the game takes it). */
export async function checkEnvelope(text, publicJwk) {
  const env = openEnvelope(text);
  if (env.errors.length) return env.errors;
  return (await verifyEnvelope(env, publicJwk)) ? [] : ['the signature does not hold for this key'];
}

/** Whether `dir` is the repository or inside it. */
export const insideRepo = (dir, root = ROOT) => {
  const rel = path.relative(root, path.resolve(dir));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

/** The public JWK in src/remote/publicKey.ts, or null while it has none. */
function builtInKey() {
  const src = fs.readFileSync(path.join(ROOT, 'src/remote/publicKey.ts'), 'utf8');
  const m = /REMOTE_PUBLIC_KEY[^=]*=\s*(\{[^}]*\}|null)/.exec(src);
  return m && m[1] !== 'null' ? JSON.parse(m[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"')) : null;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

async function main([cmd, ...args]) {
  if (cmd === 'keygen' && args[0]) {
    if (insideRepo(args[0])) throw new Error('keep the key out of the repository: pick a folder outside it');
    fs.mkdirSync(args[0], { recursive: true });
    const priv = path.join(args[0], 'remote-private.jwk');
    if (fs.existsSync(priv)) throw new Error(`${priv} already exists`);
    const { privateJwk, publicJwk } = await generateKeys();
    fs.writeFileSync(priv, JSON.stringify(privateJwk), { mode: 0o600 });
    fs.writeFileSync(path.join(args[0], 'remote-public.jwk'), JSON.stringify(publicJwk));
    console.log(`private key: ${priv} (keep it there; never commit it)\nREMOTE_PUBLIC_KEY for src/remote/publicKey.ts:\n${JSON.stringify(publicJwk)}`);
  } else if (cmd === 'sign' && args[1]) {
    const env = await signTable(readJson(args[0]), readJson(args[1]));
    const out = args[2] ?? 'remote.json';
    fs.writeFileSync(out, JSON.stringify(env));
    console.log(`signed table ${JSON.parse(env.body).id} -> ${out}`);
  } else if (cmd === 'verify' && args[0]) {
    const key = args[1] ? readJson(args[1]) : builtInKey();
    if (!key) throw new Error('src/remote/publicKey.ts has no key yet: pass the public .jwk');
    const errors = await checkEnvelope(fs.readFileSync(args[0], 'utf8'), key);
    if (errors.length) throw new Error(errors.join('\n'));
    console.log('the game takes this table');
  } else {
    throw new Error('usage: keygen <folder> | sign <table.json> <private.jwk> [out] | verify <remote.json> [public.jwk]');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
