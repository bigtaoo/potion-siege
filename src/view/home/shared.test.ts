// A round button's caption: one line while it fits, two before it shrinks far, never wider than
// its room.
import '../layout/measure';
import { Container, Graphics } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { newMeta } from '../../sim/meta';
import { PillButton } from '../kit';
import { caption, pricedBuy, within } from './shared';

describe('a caption', () => {
  it('keeps a short name on one line at its size', () => {
    const one = caption('Bonus', 128, 30);
    expect(one.scale.x).toBe(1);
    expect(one.text).not.toContain('\n');
  });

  it('breaks a long name with a space onto two lines rather than shrink it hard', () => {
    expect(caption('Heutige Herausforderung', 1000, 30).text).not.toContain('\n');
    const two = caption('Heutige Herausforderung', 200, 30);
    expect(two.text).toBe('Heutige\nHerausforderung');
    expect(two.width).toBeLessThanOrEqual(200);
  });

  it('shrinks a long word it cannot break', () => {
    const word = caption('Einstellungen', 80, 30);
    expect(word.width).toBeLessThanOrEqual(80);
    expect(word.scale.x).toBeLessThan(1);
  });
});

describe('a held buy', () => {
  it('slides its note in over its card, the least it can', () => {
    expect(within(0, 100, -300, 300)).toBe(0);
    expect(within(280, 100, -300, 300)).toBe(250);
    expect(within(-280, 100, -300, 300)).toBe(-250);
    expect(within(280, 700, -300, 300)).toBe(0);
  });

  it("raises its card over the row and keeps the pace's note inside it", () => {
    const m = newMeta();
    m.runs = 1;
    m.heroes.fire = 3;
    m.crystals = 10_000;
    const row = new Container();
    const card = () => row.addChild(new Container()).addChild(new Graphics().rect(-400, -100, 800, 200).fill(0)).parent!;
    const right = card();
    card();
    const b = pricedBuy(right.addChild(new PillButton('50', 200, 90, 'purple', () => {})), m, 50);
    b.position.set(280, 0);
    b.emit('pointertap', { stopPropagation: vi.fn() } as never);
    expect(row.children[row.children.length - 1]).toBe(right);
    const note = right.children.find((c) => c.label === 'refuse')!;
    expect(note.width).toBeGreaterThan(2 * (400 - 280));
    expect(note.x + note.width / 2).toBeLessThanOrEqual(400);
    expect(note.x - note.width / 2).toBeGreaterThanOrEqual(-400);
  });
});
