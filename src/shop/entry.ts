// The shop chunk (S21): loaded on the shop tab's opening, a web shop card's tap, and once after
// the launch's first frames where the host sells (boot.ts). The host's payments are asked once a
// launch; its catalog until it answers. Every outcome goes out as an `iap` event with its product.

import type { Payments, PayItem } from '../platform/types';
import { isOn } from '../sim/killSwitch';
import type { ProductId } from './catalog';
import { hostOf, type ShopGame } from './gameShop';
import { buy, settle, type Bought } from './ledger';
import type { Granted } from './grant';
import { loadShopText, st } from './text';
import { shopView } from './view';

/** The shop's opening settles again no oftener than this (a refresh rebuilds the tab). */
export const SETTLE_EVERY_MS = 60_000;

let asked: Promise<Payments | null> | null = null;
let items: PayItem[] | null = null;
let lastSettle = -Infinity;
let note: string | null = null;
let busy = false;

/** For the tests: a fresh launch. */
export function resetShop(): void {
  asked = null;
  items = null;
  lastSettle = -Infinity;
  note = null;
  busy = false;
}

/** The host's payments for a new purchase: none while the `iap` kill switch is off (sim/killSwitch.ts). */
async function sellOf(g: ShopGame): Promise<Payments | null> {
  return isOn('iap') ? payOf(g) : null;
}

function payOf(g: ShopGame): Promise<Payments | null> {
  asked ??= (async () => {
    try {
      return (await g.platform.payments?.()) ?? null;
    } catch {
      return null;
    }
  })();
  return asked;
}

/** The words for what a purchase or a settle handed out. */
export function gotNote(got: Granted): string {
  if (got.product === 'noads') return st('gotNoAds');
  if (got.product === 'starter') return st('gotStarter');
  if (got.product === 'pass' && got.track) return st('gotPass');
  return got.shards ? st('gotBoth', { c: got.crystals, s: got.shards }) : st('gotCrystals', { c: got.crystals });
}

const NOTES: Partial<Record<Bought['outcome'], 'cancelled' | 'failed' | 'busy'>> = { cancelled: 'cancelled', failed: 'failed', busy: 'busy' };

function show(g: ShopGame): void {
  g.homeUi.shop = shopView(g.save, items, busy, note);
  if (g.flow.home && g.homeUi.tab === 'shop') g.refresh();
}

async function settleWith(g: ShopGame, pay: Payments, op: 'settle' | 'restore'): Promise<Granted[] | null> {
  lastSettle = Date.now();
  const r = await settle(hostOf(g, pay));
  if (!r) return null;
  for (const got of r.granted) g.analytics.track('iap', { op, product: got.product, outcome: 'granted', host: pay.host, run: g.save.runs });
  if (r.granted.length > 0) note = gotNote(r.granted[r.granted.length - 1]);
  return r.granted;
}

/** After the launch's first frames: orders paid and not handed out (a tab closed mid-purchase)
 *  handed out now, and the ones our server has not seen sent. */
export async function launch(g: ShopGame): Promise<void> {
  const pay = await payOf(g);
  if (!pay) return;
  await loadShopText();
  const got = await settleWith(g, pay, 'settle');
  if (got && got.length > 0 && g.flow.home) g.refresh();
}

/** The shop tab opened: the cards with … at once, then the host's prices; a settle at most once a minute. */
export async function open(g: ShopGame): Promise<void> {
  const pay = await sellOf(g);
  if (!pay) return;
  await loadShopText();
  if (!g.homeUi.shop) show(g);
  if (!items || items.length === 0) {
    const list = await pay.catalog();
    items = list.length > 0 ? list : items;
  }
  if (Date.now() - lastSettle >= SETTLE_EVERY_MS) await settleWith(g, pay, 'settle');
  show(g);
}

/** The host's price of `id` (the catalog asked once a launch), or null where it does not sell it. */
export async function priceOf(g: ShopGame, id: string): Promise<string | null> {
  const pay = await sellOf(g);
  if (!pay) return null;
  if (!items || items.length === 0) {
    const list = await pay.catalog();
    items = list.length > 0 ? list : items;
  }
  return items?.find((i) => i.id === id)?.price ?? null;
}

/** A card's price tapped: the note shown after it, or null when nothing was tried. */
export async function buyItem(g: ShopGame, id: string): Promise<string | null> {
  const pay = await sellOf(g);
  if (!pay || busy) return null;
  await loadShopText();
  busy = true;
  note = null;
  show(g);
  g.menu.interactiveChildren = false;
  let r: Bought = { outcome: 'failed' };
  try {
    r = await buy(hostOf(g, pay), id as ProductId);
  } finally {
    g.menu.interactiveChildren = true;
    busy = false;
  }
  g.analytics.track('iap', { op: 'buy', product: id, outcome: r.outcome, host: pay.host, run: g.save.runs });
  const word = NOTES[r.outcome];
  note = r.got ? gotNote(r.got) : r.outcome === 'owned' ? st('owned') : word ? st(word) : null;
  if (r.got) g.platform.celebrate();
  show(g);
  return note;
}

/** Restore purchases on the web: the host's open orders and owned products settled now. */
export async function restore(g: ShopGame): Promise<void> {
  const pay = await payOf(g);
  if (!pay || busy) return;
  busy = true;
  show(g);
  let got: Granted[] | null = null;
  try {
    got = await settleWith(g, pay, 'restore');
  } finally {
    busy = false;
  }
  if (got === null) note = st('failed');
  else if (got.length === 0) note = st('nothing');
  else note = st('restored');
  show(g);
}
