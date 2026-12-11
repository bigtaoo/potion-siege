import { describe, expect, it } from 'vitest';
import { BRIDGE_CONFIG } from '../../vite.playgama.config.js';
import { PRODUCTS } from './catalog';

// Bridge's payments.purchase(id) only knows the ids listed in playgama-bridge-config.json
// (wiki api/payments), so every product the shop can offer on Playgama must be listed there.
describe('Playgama bridge config', () => {
  it('lists every shop product under payments', () => {
    expect(BRIDGE_CONFIG.payments.map((p) => p.id).sort()).toEqual(PRODUCTS.map((p) => p.id).sort());
  });
});
