// The remote config's rules, shared by the three places that touch a table: the collector that
// serves it (server/remoteConfig.mjs), the owner's signing script (scripts/remoteConfig.mjs) and
// the game (src/sim/remote.ts, src/remote/). Plain JavaScript with no imports, so node runs it as is
// in the container and Vite bundles it into the game.
//
// A table is { id, set, buckets?, events? }: `set` is a flat map of allowed dotted keys to
// values, applied to every player; `buckets` maps a bucket range ("0-4", "7") to a set that
// applies on top for the players in it. A player's bucket, 0 to BUCKETS - 1, is fixed on their
// first launch (src/analytics/analytics.ts PlayerRecord.bucket): the install ID's hash (bucketOf)
// when there is one then, else a random draw. `events` lists up to MAX_EVENTS limited-time
// events, whose own rules are in server/eventKeys.mjs: passed in as `checkEvents` where a table is
// signed or served; the game's main chunk only lets the list through, and its lazy live chunk
// takes the events that pass.
//
// Only the keys in ALLOWED can change remotely: the first stages' wave counts, the enemy hit point
// scales, the battle rewards and the feature flags. Anything else, or a value out of its range,
// is refused: the signing script will not sign such a table, the collector will not serve it,
// and the game takes no part of it.
//
// A served table is an envelope { body, sig }: `body` is the table as JSON text, `sig` its ECDSA
// P-256 SHA-256 signature (IEEE P1363, base64) by the owner's private key. The game holds the
// public key and takes a table only when the signature holds (verifyEnvelope).

/** How many buckets players are split into. */
export const BUCKETS = 10;
/** The longest table id. */
export const MAX_ID = 40;
/** The largest envelope the collector serves and the game reads, in UTF-8 bytes (utf8Bytes). */
export const MAX_ENVELOPE = 16 * 1024;
/** Waves a stage may run (waves.ramp). Under 5 the boss comes before the potions are up to it:
 *  on 2-4 a new player's first battle (FIRST_SEED) is lost at every pace
 *  (src/remote/firstSeedRemote.test.ts holds every allowed count to a win). */
export const RAMP_MIN = 5;
export const RAMP_MAX = 12;
/** Events in one table, at most (server/eventKeys.mjs MAX_EVENTS). */
export const MAX_EVENTS = 4;

/** How many bytes `text` takes as UTF-8, without encoding it (no TextEncoder needed).
 *  @param {string} text @returns {number} */
export function utf8Bytes(text) {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    // a surrogate pair is one 4-byte character: 2 for each half
    else if (c >= 0xd800 && c <= 0xdfff) n += 2;
    else n += 3;
  }
  return n;
}

/** @typedef {number | number[] | boolean} RemoteValue */
/** @typedef {Record<string, RemoteValue>} RemoteSet */
/** @typedef {{ id: string, set: RemoteSet, buckets?: Record<string, RemoteSet>, events?: unknown[] }} RemoteTable */
/** @typedef {(raw: unknown) => { events: unknown[], errors: string[] }} EventCheck */
/** @typedef {{ body: string, sig: string, table: RemoteTable, errors: string[] }} OpenedEnvelope */

/** Each feature flag and its value when no table sets it. */
export const FLAG_DEFAULTS = Object.freeze({
  /** The chapter card shown when a new chapter starts (src/game/storyBeats.ts). */
  chapterCards: true,
  /** The story line on the first battle's result screen (src/game/storyBeats.ts). */
  storyIntro: true,
  /** The season pass's entry on the home screen (src/live/); levels reached stay claimable without it. */
  pass: true,
  // The kill switches (src/sim/killSwitch.ts; docs/release.md section 9 says how to flip them): a
  // build made with PS_OFF has them off whatever a table says.
  /** Limited-time events (src/live/gameHost.ts): off, none shows; coins in hand pay out at their close. */
  events: true,
  /** New web purchases (src/shop/entry.ts, the pass's paid track): off, no paid cards; paid orders still settle. */
  iap: true,
  /** Friends, duels and the share picture (src/social/): off, the home button and the result strip go. */
  social: true,
});

/** @param {number} lo @param {number} hi @param {boolean} [int] */
const num = (lo, hi, int = false) => (/** @type {unknown} */ v) =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi && (!int || Number.isInteger(v));
/** @param {unknown} v */
const bool = (v) => typeof v === 'boolean';
/** @param {unknown} v */
const ramp = (v) => Array.isArray(v) && v.length >= 1 && v.length <= 10 && v.every(num(RAMP_MIN, RAMP_MAX, true));

/** The fixed keys and the check a value must pass (balance.json paths). @type {Record<string, (v: unknown) => boolean>} */
const FIXED = {
  'waves.ramp': ramp,
  'endless.hpScale': num(0.25, 4),
  'meta.reward.perWave': num(0, 50),
  'meta.reward.perKills': num(0, 100),
  'meta.reward.winBonus': num(0, 500),
  'meta.reward.firstClear': num(0, 500),
  'meta.reward.stageStep': num(0, 1),
};
const STAGE_SCALE = /^meta\.stageHpScale\.([1-9]\d{0,2})$/;
const FLAG = /^flags\.([A-Za-z]\w{0,31})$/;
const scale = num(0.25, 4);

/** The check for `key`'s value, or null when the key cannot change remotely. @param {string} key
 * @returns {((v: unknown) => boolean) | null} */
export function checkFor(key) {
  if (Object.hasOwn(FIXED, key)) return FIXED[key];
  if (STAGE_SCALE.test(key)) return scale;
  const flag = FLAG.exec(key);
  if (flag && Object.hasOwn(FLAG_DEFAULTS, flag[1])) return bool;
  return null;
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * The allowed part of `set`, and what was wrong with the rest. Arrays are copied.
 * @param {unknown} set @param {string} [where] @returns {{ set: RemoteSet, errors: string[] }}
 */
export function cleanSet(set, where = 'set') {
  /** @type {RemoteSet} */
  const out = {};
  /** @type {string[]} */
  const errors = [];
  if (!isObject(set)) return { set: out, errors: [`${where} is not an object`] };
  for (const [key, value] of Object.entries(set)) {
    const ok = checkFor(key);
    if (!ok) errors.push(`${where}: ${key} cannot change remotely`);
    else if (!ok(value)) errors.push(`${where}: ${key} = ${JSON.stringify(value)} is out of range`);
    else out[key] = Array.isArray(value) ? [...value] : /** @type {RemoteValue} */ (value);
  }
  return { set: out, errors };
}

const RANGE = /^(\d)(?:-(\d))?$/;

/** The buckets a range key covers ("3" or "0-4"), or null when it is not one. @param {string} key */
export function bucketsIn(key) {
  const m = RANGE.exec(key);
  if (!m) return null;
  const lo = Number(m[1]);
  const hi = m[2] === undefined ? lo : Number(m[2]);
  return lo <= hi && hi < BUCKETS ? { lo, hi } : null;
}

/**
 * A table as the rules allow it, and what is wrong with it. Only a table with no errors is
 * signed, served or taken. `checkEvents` (eventKeys.mjs cleanEvents) checks each event; without
 * it the list only has to be a list of at most MAX_EVENTS.
 * @param {unknown} raw @param {EventCheck} [checkEvents] @returns {{ table: RemoteTable, errors: string[] }}
 */
export function cleanTable(raw, checkEvents) {
  /** @type {string[]} */
  const errors = [];
  if (!isObject(raw)) return { table: { id: '', set: {} }, errors: ['the table is not an object'] };
  const id = typeof raw.id === 'string' && new RegExp(`^[\\w.-]{1,${MAX_ID}}$`).test(raw.id) ? raw.id : '';
  if (!id) errors.push(`id must be 1 to ${MAX_ID} letters, digits, _ . or -`);
  for (const k of Object.keys(raw)) if (!['id', 'set', 'buckets', 'events'].includes(k)) errors.push(`unknown field ${k}`);
  const base = cleanSet(raw.set ?? {});
  errors.push(...base.errors);
  /** @type {RemoteTable} */
  const table = { id, set: base.set };
  if (raw.buckets !== undefined) {
    if (!isObject(raw.buckets)) errors.push('buckets is not an object');
    else {
      /** @type {Record<string, RemoteSet>} */
      const arms = {};
      const taken = new Set();
      for (const [key, set] of Object.entries(raw.buckets)) {
        const span = bucketsIn(key);
        if (!span) {
          errors.push(`buckets: ${key} is not a bucket or range of 0 to ${BUCKETS - 1}`);
          continue;
        }
        for (let b = span.lo; b <= span.hi; b++) {
          if (taken.has(b)) errors.push(`buckets: bucket ${b} is in two ranges`);
          taken.add(b);
        }
        const arm = cleanSet(set, `buckets.${key}`);
        errors.push(...arm.errors);
        arms[key] = arm.set;
      }
      table.buckets = arms;
    }
  }
  if (raw.events !== undefined) {
    if (!Array.isArray(raw.events) || raw.events.length > MAX_EVENTS) errors.push(`events must be a list of at most ${MAX_EVENTS}`);
    else if (checkEvents) {
      const ev = checkEvents(raw.events);
      errors.push(...ev.errors);
      table.events = ev.events;
    } else table.events = [...raw.events];
  }
  return { table, errors };
}

/**
 * The set a player in `bucket` gets from `table`, and the bucket range (arm) that added to it.
 * With no bucket (no install ID yet) only the table's own set applies.
 * @param {RemoteTable} table @param {number | undefined} bucket @returns {{ set: RemoteSet, arm?: string }}
 */
export function setFor(table, bucket) {
  const set = { ...table.set };
  if (bucket === undefined || !table.buckets) return { set };
  for (const [key, extra] of Object.entries(table.buckets)) {
    const span = bucketsIn(key);
    if (span && bucket >= span.lo && bucket <= span.hi) return { set: { ...set, ...extra }, arm: key };
  }
  return { set };
}

/**
 * A player's bucket from the install ID: FNV-1a (32 bits) over its UTF-16 units, modulo BUCKETS.
 * The same ID always lands in the same bucket, on every build and on the report's side.
 * @param {string} uid @returns {number}
 */
export function bucketOf(uid) {
  let h = 0x811c9dc5;
  for (let i = 0; i < uid.length; i++) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % BUCKETS;
}

/**
 * An envelope's text opened: its body, signature and table, and what is wrong with it (the
 * signature is not checked here: verifyEnvelope). `checkEvents` as for cleanTable.
 * @param {string} text @param {EventCheck} [checkEvents] @returns {OpenedEnvelope}
 */
export function openEnvelope(text, checkEvents) {
  const empty = { body: '', sig: '', table: { id: '', set: {} } };
  if (utf8Bytes(text) > MAX_ENVELOPE) return { ...empty, errors: [`the envelope is over ${MAX_ENVELOPE} bytes`] };
  let env = null;
  try {
    env = JSON.parse(text);
  } catch {
    // not JSON
  }
  if (!isObject(env) || typeof env.body !== 'string' || typeof env.sig !== 'string' || !/^[A-Za-z0-9+/]{86}==$/.test(env.sig)) {
    return { ...empty, errors: ['not an envelope { body, sig } with a P-256 signature'] };
  }
  let raw = null;
  try {
    raw = JSON.parse(env.body);
  } catch {
    return { ...empty, errors: ['the body is not JSON'] };
  }
  const { table, errors } = cleanTable(raw, checkEvents);
  return { body: env.body, sig: env.sig, table, errors };
}

/** The ECDSA parameters, for importKey and for sign/verify. */
export const KEY_ALGO = Object.freeze({ name: 'ECDSA', namedCurve: 'P-256' });
export const SIGN_ALGO = Object.freeze({ name: 'ECDSA', hash: 'SHA-256' });

/** @param {string} b64 */
const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/**
 * Whether `sig` is the signature of `body` by the private half of `publicJwk`, with WebCrypto
 * (the browser's, or node's globalThis.crypto). False, never a throw, for any failure.
 * @param {{ body: string, sig: string }} env @param {JsonWebKey} publicJwk @returns {Promise<boolean>}
 */
export async function verifyEnvelope(env, publicJwk) {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return false;
    const key = await subtle.importKey('jwk', publicJwk, KEY_ALGO, false, ['verify']);
    return await subtle.verify(SIGN_ALGO, key, bytesOf(env.sig), new TextEncoder().encode(env.body));
  } catch {
    return false;
  }
}
