// What the web shop sells (S21, ref/design/s21-web-iap.md §3): one table for Playgama and Yandex,
// and the iOS ad-free card under its own App Store id. No paid currency: crystals, shards, the
// starter's badge, the season's paid track and no ads. Prices are never ours: each host's catalog
// gives them in the player's currency; a product the host does not list is not shown.

import type { Permanent } from '../sim/iapSave';

export type ProductId = 'noads' | 'starter' | 'gems_s' | 'gems_m' | 'gems_l' | 'pass';

export interface Product {
  id: ProductId;
  /** Kept for good (iapSave owned) or used once and bought again (consumed at the host). */
  kind: 'permanent' | 'consumable';
  crystals?: number;
  shards?: number;
  /** The starter's badge (Alchemist's apprentice), shown while the starter is owned. */
  badge?: boolean;
  /** The current season's paid track (grant.ts). */
  pass?: boolean;
  /** No interstitials, rewarded ads paid without the ad (game/adFree.ts). */
  noAds?: boolean;
  /** More crystals per dollar than the smallest pack, as the card's tag says it. */
  bonus?: number;
}

export const PRODUCTS: readonly Product[] = [
  { id: 'noads', kind: 'permanent', noAds: true },
  { id: 'starter', kind: 'permanent', crystals: 5000, shards: 500, badge: true },
  { id: 'gems_s', kind: 'consumable', crystals: 2000 },
  { id: 'gems_m', kind: 'consumable', crystals: 12000, bonus: 20 },
  { id: 'gems_l', kind: 'consumable', crystals: 30000, bonus: 50 },
  { id: 'pass', kind: 'consumable', pass: true },
];

/** The starter pack is offered once stage STARTER_AFTER is cleared (no countdown). */
export const STARTER_AFTER = 8;

/** The App Store id of the ad-free card (platform/ios/storeKit.ts sells it there). */
export const IOS_IDS: Partial<Record<ProductId, string>> = { noads: 'com.gamestao.potionsiege.adfree' };

export const productOf = (id: string): Product | null => PRODUCTS.find((p) => p.id === id) ?? null;

export const isPermanent = (p: Product): p is Product & { id: Permanent } => p.kind === 'permanent';
