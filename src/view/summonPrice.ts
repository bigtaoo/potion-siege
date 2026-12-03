// What the battle's two big buttons say and how they look (kit/buttonFace.ts states):
// - 召唤's price (audit V5): the gold, "free" for a free summon (the first battle's next gift too,
//   while its countdown fills the bar), and nothing at all while some other free one cannot be
//   taken, so a button that cannot be pressed never reads "0"
// - lit when a tap works; darkened with the price in red while the gold is short; locked while it
//   waits on a gift or a full grid, which it says what to do about; off while the battle is paused
//   or over
import { t } from '../i18n';
import type { Battle } from '../sim/battle';
import type { ButtonState } from './kit';

/** A button's caption, the price under it ('' for none) and its state. */
export interface ButtonLook {
  caption: string;
  price: string;
  state: ButtonState;
}

export function summonPrice(b: Battle): string {
  const cost = b.summonCost();
  return cost > 0 ? `${cost}` : b.canSummon() || b.giftLeft() > 0 ? t('free') : '';
}

/** 召唤: `pair`, whether a full grid has two potions to fuse (what its caption asks for then). */
export function summonLook(b: Battle, pair: boolean): ButtonLook {
  const price = summonPrice(b);
  if (b.paused) return { caption: t('summon'), price, state: 'off' };
  if (b.freeSlots().length === 0) return { caption: t(pair ? 'full.merge' : 'full.upgrade'), price: '', state: 'locked' };
  if (b.canSummon()) return { caption: t('summon'), price, state: 'ready' };
  const cost = b.summonCost();
  return { caption: t('summon'), price, state: cost > 0 && b.gold < cost ? 'poor' : 'locked' };
}

/** 强化. */
export function upgradeLook(b: Battle): ButtonLook {
  const state = b.paused ? 'off' : b.canUpgrade() ? 'ready' : 'poor';
  return { caption: t('upgrade'), price: `${b.upgradeCost()}`, state };
}
