// The web shop's cards (view/home/types.ts ShopView) from the host's catalog and the save: only
// the products the host sells, at its prices; the starter kit once stage STARTER_AFTER is beaten,
// and kept (as owned) once bought.

import type { PayItem } from '../platform/types';
import { owns } from '../sim/iapSave';
import type { MetaSave } from '../sim/meta';
import type { ShopCard, ShopView } from '../view/home/types';
import { productOf, STARTER_AFTER, type ProductId } from './catalog';
import { st } from './text';

const GEMS: readonly ProductId[] = ['gems_s', 'gems_m', 'gems_l'];

/** The cards of the products in `items` (all of ours with no price yet when `items` is null). */
export function shopView(m: MetaSave, items: readonly PayItem[] | null, busy: boolean, note: string | null): ShopView | null {
  const priceOf = (id: ProductId): string | null | undefined => (items ? items.find((i) => i.id === id)?.price : null);
  const card = (id: ProductId, title: string, line: string): ShopCard | null => {
    const price = priceOf(id);
    if (price === undefined) return null;
    const p = productOf(id);
    const owned = p?.kind === 'permanent' && owns(m.iap, id as 'noads' | 'starter');
    return { id, title, line, price, owned, ...(p?.bonus ? { tag: st('bonus', { n: p.bonus }) } : {}) };
  };
  const starterP = productOf('starter');
  const starterOpen = m.cleared >= STARTER_AFTER || owns(m.iap, 'starter');
  const starter = starterOpen
    ? card('starter', st('starter'), st('starterLine', { c: starterP?.crystals ?? 0, s: starterP?.shards ?? 0, badge: st('badge') }))
    : null;
  const gems = GEMS.flatMap((id) => {
    const c = card(id, st(id as 'gems_s'), st('gemsLine', { c: productOf(id)?.crystals ?? 0 }));
    return c ? [c] : [];
  });
  const noAds = card('noads', st('noads'), st('noadsLine'));
  if (!starter && gems.length === 0 && !noAds) return null;
  return { head: st('head'), starter, gems, noAds, busy, note, restore: st('restore') };
}
