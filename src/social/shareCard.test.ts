import { describe, expect, it } from 'vitest';
import { Text, type Container, type Renderer } from 'pixi.js';
import type { Battle } from '../sim/battle';
import { factsOf, shareCard, sharePng } from './shareCard';

const texts = (c: Container): string[] => c.children.filter((x): x is Text => x instanceof Text).map((x) => x.text);
const battle = (dealt: Record<string, number>) =>
  ({ wave: 23, setup: { stage: 7 }, dealt: new Proxy(dealt, { get: (o, k) => o[k as string] ?? 0 }) }) as unknown as Battle;

describe('the share picture', () => {
  it('a tower run: the wave, the best, the potions that dealt most', () => {
    const f = factsOf(battle({ fire: 5, ice: 50, poison: 9 }), true, 2, 30);
    expect(f).toEqual({ wave: 23, stage: 7, stars: null, best: 30, kinds: ['ice', 'poison', 'fire'] });
    const c = shareCard(f);
    expect(texts(c)).toEqual(['Potion Siege', 'Wave 23 in the tower', 'Best tower wave: 30']);
    expect(c.children).toHaveLength(1 + 3 + 3);
  });
  it('a stage: its stars, never the tower best', () => {
    const c = shareCard(factsOf(battle({}), false, 2, 30));
    expect(texts(c)).toEqual(['Potion Siege', 'Stage 7 cleared', '★★☆']);
  });
  it('null when the renderer cannot read it back', async () => {
    const no = { extract: { canvas: () => ({}) } } as unknown as Renderer;
    expect(await sharePng(no, factsOf(battle({}), false, 0, 0))).toBeNull();
    const broken = { extract: { canvas: () => { throw new Error('lost'); } } } as unknown as Renderer;
    expect(await sharePng(broken, factsOf(battle({}), false, 0, 0))).toBeNull();
    const png = {} as Blob;
    const ok = { extract: { canvas: () => ({ toBlob: (done: (b: Blob) => void) => done(png) }) } } as unknown as Renderer;
    expect(await sharePng(ok, factsOf(battle({}), true, null, 0))).toBe(png);
  });
});
