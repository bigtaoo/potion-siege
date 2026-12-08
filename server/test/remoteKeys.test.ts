// The remote config's rules (server/remoteKeys.mjs): the allow-list, the bucket ranges, a
// player's bucket and set, and an envelope signed with a dev key made here (never a real one).

import { describe, expect, it } from 'vitest';
import { BUCKETS, bucketOf, checkFor, cleanSet, cleanTable, openEnvelope, RAMP_MAX, RAMP_MIN, setFor, utf8Bytes, verifyEnvelope } from '../remoteKeys.mjs';
import { checkEnvelope, generateKeys, insideRepo, signTable } from '../../scripts/remoteConfig.mjs';

describe('the allow-list', () => {
  it('takes the first stages, enemy hit points, rewards and the known flags', () => {
    const { set, errors } = cleanSet({
      'waves.ramp': [5, 7, 8, 9],
      'meta.stageHpScale.1': 0.9,
      'meta.stageHpScale.56': 1.2,
      'endless.hpScale': 0.8,
      'meta.reward.winBonus': 60,
      'meta.reward.stageStep': 0.12,
      'flags.chapterCards': false,
    });
    expect(errors).toEqual([]);
    expect(set['waves.ramp']).toEqual([5, 7, 8, 9]);
    expect(Object.keys(set)).toHaveLength(7);
  });

  it('refuses every other key, an unknown flag, and values out of range or of the wrong type', () => {
    const { set, errors } = cleanSet({
      'waves.count': 9,
      'meta.heroMax': 50,
      'flags.godMode': true,
      'meta.stageHpScale.0': 1,
      'meta.stageHpScale.1000': 1,
      'waves.ramp': [1, 7],
      'endless.hpScale': 9,
      'meta.reward.perWave': '5',
      'flags.storyIntro': 1,
    });
    expect(set).toEqual({});
    expect(errors).toHaveLength(9);
    expect(checkFor('constructor')).toBeNull();
    expect(checkFor('toString')).toBeNull();
  });

  it('takes stage lengths from RAMP_MIN to RAMP_MAX waves, no shorter: a shorter first stage is lost', () => {
    expect([RAMP_MIN, RAMP_MAX]).toEqual([5, 12]);
    expect(cleanSet({ 'waves.ramp': [5, 12] }).errors).toEqual([]);
    expect(cleanSet({ 'waves.ramp': [4] }).errors).toHaveLength(1);
    expect(cleanSet({ 'waves.ramp': [6, 13] }).errors).toHaveLength(1);
  });

  it('copies arrays, so a table cannot reach into the balance through them', () => {
    const ramp = [5, 6];
    expect(cleanSet({ 'waves.ramp': ramp }).set['waves.ramp']).not.toBe(ramp);
  });
});

describe('a table', () => {
  it('needs an id, known fields only and bucket ranges that do not overlap', () => {
    expect(cleanTable({ id: 'ramp5', set: { 'waves.ramp': [5] } }).errors).toEqual([]);
    expect(cleanTable({ set: {} }).errors[0]).toMatch(/id/);
    expect(cleanTable({ id: 'a b', set: {} }).errors).toHaveLength(1);
    expect(cleanTable({ id: 'x', set: {}, extra: 1 }).errors).toEqual(['unknown field extra']);
    expect(cleanTable({ id: 'x', buckets: { '0-4': {}, '4': {} } }).errors).toEqual(['buckets: bucket 4 is in two ranges']);
    expect(cleanTable({ id: 'x', buckets: { '5-3': {}, '10': {}, a: {} } }).errors).toHaveLength(3);
    expect(cleanTable({ id: 'x', buckets: { '0-4': { 'meta.heroMax': 1 } } }).errors).toEqual(['buckets.0-4: meta.heroMax cannot change remotely']);
    expect(cleanTable(null).errors).toHaveLength(1);
    expect(cleanTable({ id: 'x', set: [] }).errors).toEqual(['set is not an object']);
  });

  it('gives a player the base set, and on top the set of the range their bucket is in', () => {
    const { table } = cleanTable({
      id: 'ab1',
      set: { 'meta.reward.winBonus': 60 },
      buckets: { '0-4': { 'waves.ramp': [5, 7, 8, 9] }, '9': { 'meta.reward.winBonus': 70 } },
    });
    expect(setFor(table, 3)).toEqual({ set: { 'meta.reward.winBonus': 60, 'waves.ramp': [5, 7, 8, 9] }, arm: '0-4' });
    expect(setFor(table, 9)).toEqual({ set: { 'meta.reward.winBonus': 70 }, arm: '9' });
    expect(setFor(table, 6)).toEqual({ set: { 'meta.reward.winBonus': 60 } });
    expect(setFor(table, undefined)).toEqual({ set: { 'meta.reward.winBonus': 60 } });
  });
});

describe('bucketOf', () => {
  it('puts the same ID in the same bucket, and spreads IDs evenly', () => {
    expect(bucketOf('abc')).toBe(bucketOf('abc'));
    const counts = new Array<number>(BUCKETS).fill(0);
    for (let i = 0; i < 5000; i++) counts[bucketOf(`p${i.toString(36)}-${(i * 7919).toString(16)}`)]++;
    for (const n of counts) expect(n).toBeGreaterThan(400);
    for (const n of counts) expect(n).toBeLessThan(600);
  });

  it('is FNV-1a: fixed values, so the game and the report always agree', () => {
    expect(bucketOf('')).toBe(0x811c9dc5 % BUCKETS);
    expect(bucketOf('a')).toBe(0xe40c292c % BUCKETS);
  });
});

describe('signing', () => {
  it('signs a table the game takes, and nothing changed after signing', async () => {
    const { privateJwk, publicJwk } = await generateKeys();
    expect(publicJwk).not.toHaveProperty('d');
    const env = await signTable({ id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } }, privateJwk);
    expect(await checkEnvelope(JSON.stringify(env), publicJwk)).toEqual([]);
    const opened = openEnvelope(JSON.stringify(env));
    expect(opened.table).toEqual({ id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } });
    expect(await verifyEnvelope({ ...env, body: env.body.replace('5,', '4,') }, publicJwk)).toBe(false);
    const other = await generateKeys();
    expect(await checkEnvelope(JSON.stringify(env), other.publicJwk)).toEqual(['the signature does not hold for this key']);
  });

  it('refuses to sign a table the rules refuse', async () => {
    const { privateJwk } = await generateKeys();
    await expect(signTable({ id: 'x', set: { 'meta.heroMax': 99 } }, privateJwk)).rejects.toThrow(/meta.heroMax cannot change remotely/);
  });

  it('opens only an envelope of the right shape and size', () => {
    expect(openEnvelope('nope').errors).toHaveLength(1);
    expect(openEnvelope(JSON.stringify({ body: '{}', sig: 'abc' })).errors).toHaveLength(1);
    expect(openEnvelope(JSON.stringify({ body: '{', sig: `${'A'.repeat(86)}==` })).errors).toEqual(['the body is not JSON']);
    expect(openEnvelope('x'.repeat(20000)).errors[0]).toMatch(/over/);
    // the cap is on bytes: 6000 three-byte characters are 18000 of them
    expect(openEnvelope('€'.repeat(6000)).errors[0]).toMatch(/over/);
  });

  it('counts UTF-8 bytes', () => {
    expect(['', 'a', 'é', '€', '😀', 'a€😀'].map(utf8Bytes)).toEqual([0, 1, 2, 3, 4, 8]);
    for (const s of ['plain', 'é€😀 mixed']) expect(utf8Bytes(s)).toBe(new TextEncoder().encode(s).length);
  });

  it('a bad key makes verify false, never a throw', async () => {
    expect(await verifyEnvelope({ body: '{}', sig: `${'A'.repeat(86)}==` }, { kty: 'EC' })).toBe(false);
  });

  it('keeps keys out of the repository', () => {
    expect(insideRepo('.')).toBe(true);
    expect(insideRepo('src/remote')).toBe(true);
    expect(insideRepo('../outside-the-repo-keys')).toBe(false);
  });
});
