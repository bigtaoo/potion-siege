// The shop's free crystals: the daily chest and the rewarded ads, counted per day on the save; the
// daily chest and the ad chest also bring a silver chest of cards.

import { queueChest } from './cardSave';
import type { MetaSave } from './metaSchema';
import { BALANCE } from './types';
import { earnCrystals } from './economy';

const S = BALANCE.shop;

/** Crystals in the free daily chest. */
export const CHEST_CRYSTALS = S.chest;
/** Crystals for one rewarded ad, and how many of those a day. */
export const AD_CRYSTALS = S.ad;
export const ADS_PER_DAY = S.adsPerDay;

export function chestReady(m: MetaSave, today: string): boolean {
  return today > m.shop.chestDay;
}

/** Opens today's free chest; the crystals it paid, 0 when it was opened already today. */
export function claimChest(m: MetaSave, today: string): number {
  if (!chestReady(m, today)) return 0;
  m.shop.chestDay = today;
  earnCrystals(m, S.chest);
  queueChest(m, 'silver');
  return S.chest;
}

/** The shop's ad chest of cards (a silver one) is on offer: once a day. */
export function adChestReady(m: MetaSave, today: string): boolean {
  return today > m.cards.adDay;
}

/** Queues the ad chest after its rewarded ad was watched to the end; false when today's is opened already. */
export function claimAdChest(m: MetaSave, today: string): boolean {
  if (!adChestReady(m, today)) return false;
  m.cards.adDay = today;
  queueChest(m, 'silver');
  return true;
}

/** Rewarded ads for crystals still on offer today. */
export function adsLeft(m: MetaSave, today: string): number {
  return today > m.shop.adDay ? S.adsPerDay : Math.max(0, S.adsPerDay - m.shop.ads);
}

/** Pays for a rewarded ad that was watched to the end; 0 once today's are used up. */
export function claimAd(m: MetaSave, today: string): number {
  if (adsLeft(m, today) <= 0) return 0;
  if (today > m.shop.adDay) {
    m.shop.adDay = today;
    m.shop.ads = 0;
  }
  m.shop.ads++;
  earnCrystals(m, S.ad);
  return S.ad;
}
