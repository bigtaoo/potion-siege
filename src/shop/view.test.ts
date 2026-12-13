import { beforeEach, describe, expect, it } from 'vitest';
import { setOwned } from '../sim/iapSave';
import { newMeta } from '../sim/metaSchema';
import { STARTER_AFTER } from './catalog';
import { shop as en } from './lang/en';
import { useShopText } from './text';
import { shopView } from './view';

beforeEach(() => useShopText(en));

describe("the web shop's cards", () => {
  it('shows only what the host sells, at its prices', () => {
    const m = newMeta();
    const v = shopView(m, [{ id: 'gems_m', price: '399 YAN' }], false, null)!;
    expect(v.gems.map((c) => [c.id, c.price, c.tag])).toEqual([['gems_m', '399 YAN', '+20%']]);
    expect(v.noAds).toBeNull();
    expect(shopView(m, [], false, null)).toBeNull();
  });

  it('shows every card with no price while the catalog is on its way', () => {
    const m = newMeta();
    m.cleared = STARTER_AFTER;
    const v = shopView(m, null, true, 'x')!;
    expect(v.starter?.price).toBeNull();
    expect(v.gems).toHaveLength(3);
    expect(v).toMatchObject({ busy: true, note: 'x', restore: 'Restore purchases' });
  });

  it('opens the starter kit after stage STARTER_AFTER, and keeps it as owned once bought', () => {
    const items = [{ id: 'starter', price: '$1.99' }];
    const m = newMeta();
    m.cleared = STARTER_AFTER - 1;
    expect(shopView(m, items, false, null)).toBeNull();
    m.cleared = STARTER_AFTER;
    expect(shopView(m, items, false, null)?.starter?.line).toBe('5000 crystals, 500 shards and the “Alchemist’s Apprentice” badge');
    m.cleared = 0;
    setOwned(m.iap, 'starter', true);
    expect(shopView(m, items, false, null)?.starter?.owned).toBe(true);
  });
});
