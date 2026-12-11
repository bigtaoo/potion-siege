// A product handed out into the save (S21 §3): crystals and shards straight in, the permanent
// ones owned, and the pass's paid track on the season now running, its reached levels paid at
// once. A pass bought where that cannot be (no pass yet, its season not the one now running, or
// its paid track already bought) pays the whole track at once instead (PAID_TOTAL).

import { CHEST_IDS, queueChest, type ChestId } from '../sim/cardSave';
import { earnCrystals } from '../sim/economy';
import { setOwned } from '../sim/iapSave';
import { liveCounters } from '../sim/live/counters';
import { parseLive } from '../sim/live/liveSave';
import { buyPaid, levelOf, PAID_TOTAL, passXp, type PassReward } from '../sim/live/pass';
import { seasonOf } from '../sim/live/season';
import type { MetaSave } from '../sim/meta';
import { isPermanent, type Product } from './catalog';

const isChest = (id: string): id is ChestId => (CHEST_IDS as readonly string[]).includes(id);

/** A pass reward (or a product's crystals and shards) into the save. */
export function pay(m: MetaSave, r: PassReward): void {
  if (r.crystals) earnCrystals(m, r.crystals);
  if (r.shards) m.cards.shards += r.shards;
  if (r.chest && isChest(r.chest)) queueChest(m, r.chest);
}

/** What `p` gave, for the note under the cards and the `iap` event: crystals and shards. */
export interface Granted {
  product: Product['id'];
  crystals: number;
  shards: number;
  /** The pass went onto the season's track (false: folded into crystals and shards). */
  track?: boolean;
}

/** Hands `p` out into `m` (the caller saves). `now`: the device's time, for the season. */
export function grant(m: MetaSave, p: Product, now: number): Granted {
  if (isPermanent(p)) setOwned(m.iap, p.id, true);
  const out: Granted = { product: p.id, crystals: p.crystals ?? 0, shards: p.shards ?? 0 };
  pay(m, { crystals: out.crystals, shards: out.shards });
  if (!p.pass) return out;
  const live = parseLive(m.live);
  const pass = live.pass;
  const got = pass && pass.season === seasonOf(now) ? buyPaid(pass, levelOf(passXp(pass, liveCounters(m)))) : null;
  if (!got) {
    pay(m, PAID_TOTAL);
    return { ...out, crystals: out.crystals + PAID_TOTAL.crystals, shards: out.shards + PAID_TOTAL.shards, track: false };
  }
  m.live = { ...live, pass: got.pass };
  pay(m, got.reward);
  return { ...out, crystals: out.crystals + (got.reward.crystals ?? 0), shards: out.shards + (got.reward.shards ?? 0), track: true };
}
