import { describe, expect, it } from 'vitest';
import { Battle } from '../../sim/battle';
import { battleSetup, newMeta } from '../../sim/meta';
import { LIGHT, P } from '../kit/palette';
import { CHEER, CHIP_TIME, CRACK_TIME, Finale } from './impactFinale';
import { BAR_H, BAR_Y, WALL_TOP } from './wall';

const colors = (f: Finale) => f.context.instructions.map((i) => (i.data as { style: { color: number } }).style.color);

describe("the battle's last beat on the field", () => {
  it('runs cracks down the merlons and the inner face on a loss, chips flying off, then holds them still', () => {
    const f = new Finale();
    f.update(1);
    expect(f.context.instructions).toHaveLength(0);
    f.end(false, new Battle(1, battleSetup(newMeta(), 1)));
    f.update(CRACK_TIME / 2);
    // the chips fly up off the merlons, toward the road
    expect(f.getLocalBounds().y).toBeLessThan(WALL_TOP - 60);
    expect(colors(f)).toContain(LIGHT.wall);
    f.update(CHIP_TIME);
    const b = f.getLocalBounds();
    expect(b.y).toBeGreaterThan(WALL_TOP - 60);
    expect(b.y + b.height).toBeLessThan(BAR_Y + BAR_H + 30);
    expect(b.y + b.height).toBeGreaterThan(BAR_Y + BAR_H);
    expect(colors(f)).toContain(P.line);
    expect(colors(f)).not.toContain(LIGHT.wall);
    const drawn = f.context.instructions.length;
    f.update(0.1);
    expect(f.context.instructions.length).toBe(drawn);
    expect(f.hop).toBe(0);
  });

  it('stands the cracks on the thinnest wall when it has no battle to ask', () => {
    const f = new Finale();
    f.end(false);
    f.update(CHIP_TIME + CRACK_TIME);
    expect(f.getLocalBounds().y).toBeGreaterThan(WALL_TOP - 60);
  });

  it('hops the potions CHEER.count times on a win, then stands them still', () => {
    const f = new Finale();
    f.end(true);
    f.update(CHEER.time / 2);
    expect(f.hop).toBeCloseTo(CHEER.hop);
    f.update(CHEER.time / 2);
    expect(f.hop).toBeCloseTo(0);
    f.update(CHEER.time * CHEER.count);
    expect(f.hop).toBe(0);
    expect(f.context.instructions).toHaveLength(0);
    expect(f.over).toBe(true);
    f.clear();
    expect(f.hop).toBe(0);
    // a revive clears it: the battle is on again
    expect(f.over).toBe(false);
  });
});
