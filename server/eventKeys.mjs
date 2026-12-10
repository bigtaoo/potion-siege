// The limited-time events' rules (ref/design/s20-events-pass.md §2): what an event in a signed
// remote table's `events` may say, each field in a closed range. Shared by the owner's signing
// script (scripts/remoteConfig.mjs), the collector that serves the table (server/remoteConfig.mjs)
// and the game's lazy live chunk (src/sim/live/), which takes only the events that pass. The main
// chunk's table check (remoteKeys.mjs cleanTable) only lets the array through, so none of this
// weighs on the first load. Plain JavaScript with no imports, like remoteKeys.mjs.
//
// An event is { id, kind, name, from, to, claimHours?, minCleared?, params, earn, shop }:
//   id          1-16 of a-z 0-9, used once ever: the claims are kept by it (the signing script
//               refuses one it signed before)
//   kind        lineup (a fixed lineup at a fixed level), tower (endless with 1-3 challenge rules)
//               or rush (a boss on every wave)
//   name        one of the kind's NAMES: the text comes from the game's own strings
//   from, to    UTC times "YYYY-MM-DDTHH:MMZ" (seconds allowed), 1 to 14 days apart
//   claimHours  how long the shop stays open after `to` (0-168, default 72)
//   minCleared  stages a player must have cleared to see it (5-50, default 10)
//   params      the battle, per kind (PARAMS)
//   earn        the coins, per kind (EARN), and paidRuns: runs a day that pay (1-5, default 3)
//   shop        1-8 lines { item, n, price, limit } from the catalog (SHOP), the whole shop worth
//               at most SHOP_WORTH crystals bought out. Coins are never sold: only play earns them.

/** Events in one table, at most. */
export const MAX_EVENTS = 4;
/** Events whose shown span (preview to claim end) may overlap at any moment, at most. */
export const MAX_OVERLAP = 2;
/** The whole shop bought out, in crystals (SHOP worth), at most. */
export const SHOP_WORTH = 1500;
/** Shop lines in one event, at most. */
export const MAX_SHOP = 8;
/** How long before `from` the event shows as coming. */
export const PREVIEW_MS = 24 * 3600_000;
const DAY_MS = 24 * 3600_000;

export const EVENT_KINDS = /** @type {const} */ (['lineup', 'tower', 'rush']);
/** @typedef {(typeof EVENT_KINDS)[number]} EventKind */

/** The names each kind may carry (the strings are in the live chunk's text). */
export const NAMES = Object.freeze({
  lineup: ['guestShelf', 'oldMasters', 'newBrew'],
  tower: ['frostNight', 'boilingPot', 'longStair'],
  rush: ['gearFair', 'ironParade', 'bossNight'],
});

/** The potions a lineup event may field: src/sim/types.ts HERO_KINDS (server/test/eventKeys.test.ts holds them equal). */
export const EVENT_HEROES = Object.freeze(['arcane', 'fire', 'ice', 'lightning', 'poison', 'wind', 'light', 'metal', 'vine', 'tide', 'stone', 'umbra',
  'amber', 'comet', 'charm']);
/** The rules a tower event may set: src/sim/challenge.ts MODIFIER_IDS (the same test holds them equal). */
export const EVENT_RULES = Object.freeze(['swift', 'ironWall', 'cheap', 'twinBoss', 'critDay', 'trial', 'solo', 'goldRain']);
/** The tower's: all but twinBoss, as the endless field sends its own bosses (src/sim/waves.ts isBossWave). */
export const TOWER_RULES = Object.freeze(EVENT_RULES.filter((r) => r !== 'twinBoss'));

/** @param {number} lo @param {number} hi */
const int = (lo, hi) => (/** @type {unknown} */ v) => Number.isInteger(v) && Number(v) >= lo && Number(v) <= hi;
/** @param {number} lo @param {number} hi */
const num = (lo, hi) => (/** @type {unknown} */ v) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** @param {readonly string[]} from @param {number} lo @param {number} hi */
const pick = (from, lo, hi) => (/** @type {unknown} */ v) =>
  Array.isArray(v) && v.length >= lo && v.length <= hi && new Set(v).size === v.length && v.every((x) => from.includes(x));

/** Each kind's battle fields and their checks; every one is needed. A lineup's or rush's waves end
 *  the run before the stage's own last one at most (src/sim/live/eventSetup.ts): a stage from 5 on
 *  has 10. */
export const PARAMS = Object.freeze({
  lineup: { heroes: pick(EVENT_HEROES, 4, 4), level: int(1, 40), stage: int(5, 60), waves: int(5, 10) },
  tower: { rules: pick(TOWER_RULES, 1, 3), hpScale: num(0.7, 1.5), floors: int(5, 40) },
  rush: { stage: int(10, 60), waves: int(4, 10) },
});

/** Each kind's coin fields and their checks; every one is needed (paidRuns is shared and optional). */
export const EARN = Object.freeze({
  lineup: { perWave: int(1, 5), clear: int(0, 60) },
  tower: { perFloor: int(1, 6) },
  rush: { perBoss: int(2, 20), clear: int(0, 60) },
});

/** The shop's catalog: each item's largest `n` and `limit`, and its worth in crystals (S17's
 *  rates: a wood chest 100, silver 250, gold 600, a shard 1; a pouch has a quarter of a wood's cards). */
export const SHOP = Object.freeze({
  crystals: { n: 300, limit: 5, worth: 1 },
  shards: { n: 100, limit: 5, worth: 1 },
  pouch: { n: 1, limit: 3, worth: 25 },
  wood: { n: 1, limit: 3, worth: 100 },
  silver: { n: 1, limit: 2, worth: 250 },
  gold: { n: 1, limit: 1, worth: 600 },
  badge: { n: 1, limit: 1, worth: 0 },
});
/** @typedef {keyof typeof SHOP} ShopItem */
export const SHOP_ITEMS = /** @type {ShopItem[]} */ (Object.keys(SHOP));
const PRICE = int(1, 2000);

/** @typedef {{ item: ShopItem, n: number, price: number, limit: number }} ShopLine */
/**
 * @typedef {{ id: string, kind: EventKind, name: string, from: string, to: string, claimHours: number,
 *   minCleared: number, params: Record<string, unknown>, earn: Record<string, number>, shop: ShopLine[] }} LiveEvent
 */

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?Z$/;

/** Days since 1970-01-01 of a civil date (H. Hinnant's days_from_civil, as src/sim/calendar.ts),
 *  so the game's sim can share this file with no clock in it. @param {number} y @param {number} m @param {number} d */
function civilDays(y, m, d) {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}

/** A UTC time in the table's form as ms, or NaN when it is not one (a 30 February included). @param {unknown} v */
export function timeOf(v) {
  const m = typeof v === 'string' ? TIME.exec(v) : null;
  if (!m) return NaN;
  const [y, mo, d, h, mi, s] = m.slice(1).map((x) => Number(x ?? 0));
  const monthDays = civilDays(mo === 12 ? y + 1 : y, mo === 12 ? 1 : mo + 1, 1) - civilDays(y, mo, 1);
  const ok = mo >= 1 && mo <= 12 && d >= 1 && d <= monthDays && h < 24 && mi < 60 && s < 60;
  return ok ? civilDays(y, mo, d) * DAY_MS + ((h * 60 + mi) * 60 + s) * 1000 : NaN;
}

/** An event's moments in ms: preview starts, play starts, play ends, the shop closes. @param {LiveEvent} e */
export function spanOf(e) {
  const from = timeOf(e.from);
  const to = timeOf(e.to);
  return { shown: from - PREVIEW_MS, from, to, closes: to + e.claimHours * 3600_000 };
}

/**
 * Checks `fields` of `raw` against `spec`: copies the ones that pass, names the rest.
 * @param {Record<string, (v: unknown) => boolean>} spec @param {unknown} raw @param {string} where
 * @param {string[]} errors @param {string[]} [optional] @returns {Record<string, unknown>}
 */
function cleanFields(spec, raw, where, errors, optional = []) {
  /** @type {Record<string, unknown>} */
  const out = {};
  if (!isObject(raw)) {
    errors.push(`${where} is not an object`);
    return out;
  }
  for (const k of Object.keys(raw)) if (!Object.hasOwn(spec, k)) errors.push(`${where}: unknown field ${k}`);
  for (const [k, ok] of Object.entries(spec)) {
    const v = raw[k];
    if (v === undefined) {
      if (!optional.includes(k)) errors.push(`${where}: ${k} is missing`);
    } else if (!ok(v)) errors.push(`${where}: ${k} = ${JSON.stringify(v)} is out of range`);
    else out[k] = Array.isArray(v) ? [...v] : v;
  }
  return out;
}

/** @param {unknown} raw @param {string} where @param {string[]} errors @returns {ShopLine[]} */
function cleanShop(raw, where, errors) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_SHOP) {
    errors.push(`${where} must be a list of 1 to ${MAX_SHOP} lines`);
    return [];
  }
  /** @type {ShopLine[]} */
  const out = [];
  let worth = 0;
  raw.forEach((line, i) => {
    const at = `${where}[${i}]`;
    const item = isObject(line) ? line.item : undefined;
    if (typeof item !== 'string' || !Object.hasOwn(SHOP, item)) {
      errors.push(`${at}: item must be one of ${SHOP_ITEMS.join(', ')}`);
      return;
    }
    const cap = SHOP[/** @type {ShopItem} */ (item)];
    const spec = { item: () => true, n: int(1, cap.n), price: PRICE, limit: int(1, cap.limit) };
    const clean = cleanFields(spec, line, at, errors);
    if (Object.keys(clean).length !== 4) return;
    const l = /** @type {ShopLine} */ (clean);
    worth += cap.worth * l.n * l.limit;
    out.push(l);
  });
  if (worth > SHOP_WORTH) errors.push(`${where} is worth ${worth} crystals bought out, over ${SHOP_WORTH}`);
  return out;
}

/**
 * One event as the rules allow it, and what is wrong with it. Defaults are filled in, so the
 * cleaned event cleans to itself.
 * @param {unknown} raw @param {string} [where] @returns {{ event: LiveEvent | null, errors: string[] }}
 */
export function cleanEvent(raw, where = 'event') {
  /** @type {string[]} */
  const errors = [];
  if (!isObject(raw)) return { event: null, errors: [`${where} is not an object`] };
  const known = ['id', 'kind', 'name', 'from', 'to', 'claimHours', 'minCleared', 'params', 'earn', 'shop'];
  for (const k of Object.keys(raw)) if (!known.includes(k)) errors.push(`${where}: unknown field ${k}`);
  const id = typeof raw.id === 'string' && /^[a-z0-9]{1,16}$/.test(raw.id) ? raw.id : '';
  if (!id) errors.push(`${where}: id must be 1 to 16 of a-z and 0-9`);
  const kind = /** @type {EventKind} */ (raw.kind);
  if (!EVENT_KINDS.includes(kind)) return { event: null, errors: [...errors, `${where}: kind must be one of ${EVENT_KINDS.join(', ')}`] };
  if (typeof raw.name !== 'string' || !NAMES[kind].includes(raw.name)) errors.push(`${where}: name must be one of ${NAMES[kind].join(', ')}`);
  const from = timeOf(raw.from);
  const to = timeOf(raw.to);
  if (Number.isNaN(from) || Number.isNaN(to)) errors.push(`${where}: from and to must be UTC times like 2027-01-11T00:00Z`);
  else if (to - from < DAY_MS || to - from > 14 * DAY_MS) errors.push(`${where}: from to to must be 1 to 14 days`);
  const claimHours = raw.claimHours ?? 72;
  if (!int(0, 168)(claimHours)) errors.push(`${where}: claimHours must be 0 to 168`);
  const minCleared = raw.minCleared ?? 10;
  if (!int(5, 50)(minCleared)) errors.push(`${where}: minCleared must be 5 to 50`);
  const params = cleanFields(PARAMS[kind], raw.params, `${where}.params`, errors);
  const earn = cleanFields({ ...EARN[kind], paidRuns: int(1, 5) }, raw.earn, `${where}.earn`, errors, ['paidRuns']);
  earn.paidRuns ??= 3;
  const shop = cleanShop(raw.shop, `${where}.shop`, errors);
  if (errors.length) return { event: null, errors };
  const event = { id, kind, name: /** @type {string} */ (raw.name), from: String(raw.from), to: String(raw.to), claimHours: Number(claimHours) };
  return { event: { ...event, minCleared: Number(minCleared), params, earn: /** @type {Record<string, number>} */ (earn), shop }, errors };
}

/**
 * A table's `events` as the rules allow them, and what is wrong with them: at most MAX_EVENTS,
 * ids unique, at most MAX_OVERLAP shown at once. An event with an error is left out.
 * @param {unknown} raw @returns {{ events: LiveEvent[], errors: string[] }}
 */
export function cleanEvents(raw) {
  if (!Array.isArray(raw)) return { events: [], errors: ['events is not a list'] };
  /** @type {string[]} */
  const errors = raw.length > MAX_EVENTS ? [`events: ${raw.length} events, at most ${MAX_EVENTS}`] : [];
  /** @type {LiveEvent[]} */
  const events = [];
  raw.slice(0, MAX_EVENTS).forEach((r, i) => {
    const { event, errors: e } = cleanEvent(r, `events[${i}]`);
    errors.push(...e);
    if (!event) return;
    if (events.some((x) => x.id === event.id)) errors.push(`events[${i}]: id ${event.id} is in the table twice`);
    else events.push(event);
  });
  for (const e of events) {
    const at = spanOf(e).shown;
    const shown = events.filter((x) => spanOf(x).shown <= at && at < spanOf(x).closes).length;
    if (shown > MAX_OVERLAP) errors.push(`events: ${shown} events shown at once at ${e.id}'s preview, at most ${MAX_OVERLAP}`);
  }
  return { events, errors };
}
