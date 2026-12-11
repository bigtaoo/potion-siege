// The economy bot's purchases (S21, ref/design/s21-web-iap.md section 5): BUY=starter,gems_l@1
// buys each listed product once on its day (1-based, after `@`; none: day 1), handed out as the
// game does (src/shop/grant.ts). The starter pack waits until the shop offers it (STARTER_AFTER
// stages cleared). `pass@N` buys the paid track of every season from day N on, its reached levels
// paid at once and the rest as the bot claims them. noads changes nothing here: the "+ads"
// profiles already stand for a player with the card (section 5).
import { productOf, STARTER_AFTER, type ProductId } from '../src/shop/catalog';
import { grant, pay } from '../src/shop/grant';
import { buyPaid, levelOf, passXp } from '../src/sim/live/pass';
import { liveCounters } from '../src/sim/live/counters';
import type { MetaSave } from '../src/sim/metaSchema';
import type { BotLive } from './economyLive';

export interface Buy {
  id: ProductId;
  /** The first bot day (0-based) it may be bought. */
  day: number;
}

/** BUY's list: `id[@day]` by commas. */
export function parseBuys(text: string | undefined): Buy[] {
  if (!text) return [];
  return text.split(',').map((s) => {
    const [id, day] = s.trim().split('@');
    if (!productOf(id)) throw new Error(`BUY: no product ${id}`);
    return { id: id as ProductId, day: Math.max(0, Number(day ?? 1) - 1) };
  });
}

export const BUYS = parseBuys(process.env.BUY);

/** The day's purchases; the crystals they gave (shards, chests and the rest go into the save). */
export function buyToday(m: MetaSave, live: BotLive, day: number, done: Set<string>, buys: Buy[] = BUYS): number {
  let got = 0;
  for (const b of buys) {
    if (day < b.day) continue;
    if (b.id === 'pass') {
      const p = live.pass;
      if (!p) continue;
      const bought = buyPaid(p, levelOf(passXp(p, { ...liveCounters(m), liveRuns: live.runs })));
      if (!bought) continue;
      live.pass = bought.pass;
      pay(m, bought.reward);
      got += bought.reward.crystals ?? 0;
      continue;
    }
    if (done.has(b.id) || (b.id === 'starter' && m.cleared < STARTER_AFTER)) continue;
    done.add(b.id);
    got += grant(m, productOf(b.id)!, 0).crystals;
  }
  return got;
}
