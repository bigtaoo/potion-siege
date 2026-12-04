// Sealed hot updates (scripts/otaSign.mjs): the zip the workflow publishes opens the way Capgo's
// updater opens it with our public key, and nothing made without the private key does.

import { describe, expect, it } from 'vitest';
import otaRaw from '../../../.github/workflows/ota-ios.yml?raw';
import capConfig from '../../../capacitor.config.ts?raw';
import { checkFor, configKey, openBundle, sameKey, sealFor, signBundle } from '../../../scripts/otaSign.mjs';
import { flip, testKeys } from './testOtaKeys.mjs';

// a Windows checkout has CRLF
const otaWorkflow = otaRaw.replace(/\r\n/g, '\n');
const ours = testKeys();
const theirs = testKeys();
const zip = new TextEncoder().encode('PK\u0003\u0004 a zipped dist-ios, '.repeat(200));
const configWith = (pem: string) => capConfig.replace(/const OTA_PUBLIC_KEY = `[^`]*`;/, `const OTA_PUBLIC_KEY = \`\n${pem}\`;`);
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

describe('a sealed bundle', () => {
  it('opens with our public key to the very zip that was sealed', () => {
    const s = signBundle(zip, ours.privatePem);
    expect(hex(s.data)).not.toContain(hex(zip.slice(0, 16)));
    expect(s.checksum).toMatch(/^[0-9a-f]{512}$/);
    expect(s.sessionKey).toMatch(/^[A-Za-z0-9+/]{22}==:[A-Za-z0-9+/]{342}==$/);
    expect(hex(openBundle(s.data, s, ours.publicPem))).toBe(hex(zip));
  });

  it('is refused when made with another key, changed, or sent without its session key', () => {
    const s = signBundle(zip, ours.privatePem);
    const forged = signBundle(zip, theirs.privatePem);
    expect(() => openBundle(forged.data, forged, ours.publicPem)).toThrow();
    // our session key with a forged sum, and the other way round
    expect(() => openBundle(s.data, { ...s, checksum: forged.checksum }, ours.publicPem)).toThrow();
    expect(() => openBundle(forged.data, { ...forged, sessionKey: s.sessionKey }, ours.publicPem)).toThrow();
    expect(() => openBundle(flip(s.data, 40), s, ours.publicPem)).toThrow();
    expect(() => openBundle(s.data, { checksum: s.checksum }, ours.publicPem)).toThrow('no session key');
    // a plain sha256, as an unsealed manifest has it
    expect(() => openBundle(s.data, { ...s, checksum: 'ab'.repeat(32) }, ours.publicPem)).toThrow('not sealed');
  });

  it('knows its private half', () => {
    expect(sameKey(ours.privatePem, ours.publicPem)).toBe(true);
    expect(sameKey(theirs.privatePem, ours.publicPem)).toBe(false);
  });
});

describe('the workflow seal', () => {
  it('stays plain, by its sha256, while the shell has no key', () => {
    expect(configKey(capConfig)).toBe('');
    const out = sealFor(zip, capConfig, ours.privatePem);
    expect(out.sealed).toBe(false);
    expect(hex(out.data)).toBe(hex(zip));
    expect(out.fields.checksum).toMatch(/^[0-9a-f]{64}$/);
    expect(() => checkFor(out.data, out.fields, capConfig)).not.toThrow();
    expect(() => checkFor(flip(zip, 3), out.fields, capConfig)).toThrow('sha256');
  });

  it('seals for the shell\'s key, and refuses without its private half', () => {
    const config = configWith(ours.publicPem);
    expect(configKey(config)).toBe(ours.publicPem.trim());
    const out = sealFor(zip, config, ours.privatePem);
    expect(out.sealed).toBe(true);
    expect(Object.keys(out.fields)).toEqual(['checksum', 'sessionKey']);
    expect(() => checkFor(out.data, out.fields, config)).not.toThrow();
    expect(() => checkFor(zip, { checksum: 'ab'.repeat(32) }, config)).toThrow();
    expect(() => sealFor(zip, config, undefined)).toThrow('OTA_PRIVATE_KEY');
    expect(() => sealFor(zip, config, theirs.privatePem)).toThrow('not the private half');
    expect(() => configKey('const config = {};')).toThrow();
  });

  it('reads the private key in the sealing step alone, and checks the download the same way', () => {
    expect(otaWorkflow.match(/secrets\.OTA_PRIVATE_KEY/g)).toHaveLength(1);
    const seal = /- name: Zip and seal it with the manifest\n((?: {8}.*\n)+)/.exec(otaWorkflow)?.[1] ?? '';
    expect(seal).toContain('OTA_PRIVATE_KEY: ${{ secrets.OTA_PRIVATE_KEY }}');
    expect(seal).toContain('node scripts/otaSign.mjs seal "$OUT/$V.zip" capacitor.config.ts');
    expect(seal).toContain('+ ($seal | del(.checksum))');
    expect(otaWorkflow).toContain('node scripts/otaSign.mjs check /tmp/got.zip dist-ota/manifest.json capacitor.config.ts');
  });

  it('carries a public key in the shell and never a private one', () => {
    expect(capConfig).toContain('...(OTA_PUBLIC_KEY.trim() ? { publicKey: OTA_PUBLIC_KEY.trim() } : {})');
    expect(capConfig).not.toMatch(/PRIVATE KEY/);
    const key = configKey(capConfig);
    if (key) expect(key).toMatch(/^-----BEGIN RSA PUBLIC KEY-----\n[\s\S]+\n-----END RSA PUBLIC KEY-----$/);
  });
});
