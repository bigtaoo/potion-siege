import { Container, Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { CONFETTI, EndShow, HOLD, OPEN, STAR } from './endShow';

function board(lit: number) {
  const shade = new Container();
  const box = new Container();
  box.scale.set(0.8);
  const row = new Container();
  box.addChild(row);
  // left, right, middle: the middle one drawn on top
  for (const [i, x] of [-100, 100, 0].entries()) {
    const s = new Graphics();
    s.label = i < lit ? 'star' : 'starOff';
    s.position.set(x, 50);
    row.addChild(s);
  }
  return { shade, box, row };
}

describe('the result board coming up', () => {
  it('darkens the screen while the field plays its last beat, the board deaf to taps until it opens', () => {
    const { shade, box } = board(3);
    const show = new EndShow(shade, box, true, true, 1080, 1920);
    show.update(HOLD.won / 2);
    expect(shade.alpha).toBeGreaterThan(0);
    expect(shade.alpha).toBeLessThan(1);
    expect(box.alpha).toBe(0);
    expect(box.interactiveChildren).toBe(false);
    show.update(HOLD.won / 2 + OPEN * 0.1);
    expect(box.interactiveChildren).toBe(true);
    expect(box.scale.x).toBeLessThan(0.7);
    // past its size on the way open, then at it
    show.update(OPEN * 0.5);
    expect(box.scale.x).toBeGreaterThan(0.8);
    show.update(OPEN);
    expect(box.scale.x).toBeCloseTo(0.8);
    expect(box.alpha).toBe(1);
  });

  it('drops the lit stars in one by one, left to right, and leaves the unlit ones be', () => {
    const { shade, box, row } = board(2);
    const show = new EndShow(shade, box, true, false, 1080, 1920);
    const [left, right, off] = row.children;
    show.update(HOLD.won + OPEN + STAR.after + STAR.fall / 2);
    expect(left.alpha).toBe(1);
    expect(left.y).toBeLessThan(50);
    expect(right.alpha).toBe(0);
    expect(off.alpha).toBe(1);
    show.update(STAR.gap);
    expect(left.y).toBe(50);
    expect(right.alpha).toBe(1);
    show.update(STAR.fall + 0.4);
    expect(right.y).toBe(50);
    expect(right.scale.x).toBeCloseTo(1);
    expect(show.done).toBe(true);
    expect(shade.alpha).toBe(1);
  });

  it('throws confetti on a win until it has fallen, and none on a loss', () => {
    const won = board(3);
    const show = new EndShow(won.shade, won.box, true, true, 1080, 1920);
    show.update(HOLD.won + 1);
    expect(show.context.instructions.length).toBeGreaterThan(10);
    expect(show.done).toBe(false);
    show.update(CONFETTI.time);
    expect(show.done).toBe(true);
    const lost = board(0);
    const sad = new EndShow(lost.shade, lost.box, false, false, 1080, 1920);
    sad.update(HOLD.lost + 0.5);
    expect(sad.context.instructions).toHaveLength(0);
    expect(sad.done).toBe(true);
  });

  it('puts everything at rest at once when asked', () => {
    const { shade, box, row } = board(3);
    const show = new EndShow(shade, box, true, true, 1080, 1920);
    show.finish();
    expect(show.done).toBe(true);
    expect(box.alpha).toBe(1);
    expect(box.scale.x).toBeCloseTo(0.8);
    expect(row.children.every((s) => s.alpha === 1)).toBe(true);
  });
});

describe('the stars’ sounds', () => {
  it('sounds once as each lit star lands, and not at all when skipped', () => {
    const { shade, box } = board(2);
    const show = new EndShow(shade, box, true, false, 1080, 1920);
    const cues: string[] = [];
    show.sound = (c) => cues.push(c);
    show.update(HOLD.won + OPEN + STAR.after + STAR.fall + 0.01);
    expect(cues).toEqual(['star']);
    show.update(STAR.gap);
    expect(cues).toEqual(['star', 'star']);
    show.update(5);
    expect(cues).toEqual(['star', 'star']);
    const skipped = new EndShow(board(3).shade, board(3).box, true, false, 1080, 1920);
    skipped.sound = (c) => cues.push(c);
    skipped.finish();
    expect(cues.length).toBe(2);
  });
});
