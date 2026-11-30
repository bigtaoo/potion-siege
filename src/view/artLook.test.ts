// Which art an enemy is drawn in: a boss in its second state takes that state's look.

import { describe, expect, it } from 'vitest';
import { artLook } from './artLook';

describe('artLook', () => {
  it('draws a kind in its own look, with or without the enemy', () => {
    expect(artLook('grunt')).toBe('grunt');
    expect(artLook('tripod')).toBe('tripod');
    expect(artLook('gear', {})).toBe('gear');
  });

  it('draws the tripod bare once its jar is broken, and only a tripod that grows one', () => {
    expect(artLook('tripod', { shieldMax: 50, shield: 20 })).toBe('tripod');
    expect(artLook('tripod', { shieldMax: 50, shield: 0 })).toBe('tripod_bare');
    expect(artLook('tripod', { shield: 0 })).toBe('tripod');
    expect(artLook('clock', { shieldMax: 50, shield: 0 })).toBe('clock');
  });

  it('draws the gear king as its bare core once the cog is off', () => {
    expect(artLook('gear', { core: true })).toBe('gear_core');
    expect(artLook('anvil', { core: true })).toBe('anvil');
  });
});
