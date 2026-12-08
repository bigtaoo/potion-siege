import '../layout/measure';
import { Container, Rectangle } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { RewardLayer } from './layer';
import { backOut, calmShow, clamp01, easeOut, Show, SHOW_MAX, span, type RewardCue } from './show';

/** A show that writes down what it drew. */
class Probe extends Show {
  readonly length: number;
  drawn: number[] = [];
  constructor(
    readonly blocking: boolean,
    length = 1,
  ) {
    super();
    this.length = length;
    this.cues = [
      { at: 0, cue: 'gain' },
      { at: 0.5, cue: 'chestOpen' },
      { at: 0.9, cue: 'star' },
    ];
  }
  protected draw(t: number): void {
    this.drawn.push(t);
  }
}

const heard = (s: Show | RewardLayer): RewardCue[] => {
  const out: RewardCue[] = [];
  s.sound = (c) => out.push(c);
  return out;
};

describe('the timing helpers', () => {
  it('clamps, spans and eases', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(span(0.5, 0, 1)).toBe(0.5);
    expect(span(-1, 0, 1)).toBe(0);
    // an empty span is a step at its end
    expect(span(0.9, 1, 1)).toBe(0);
    expect(span(1, 1, 1)).toBe(1);
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
    expect(backOut(1)).toBeCloseTo(1);
    expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map(backOut))).toBeGreaterThan(1);
  });

  it('plays calm with the shake setting off, or left as the system and the system asking for less motion', () => {
    expect(calmShow(false, false)).toBe(true);
    expect(calmShow(true, true)).toBe(false);
    expect(calmShow(null, true)).toBe(true);
    expect(calmShow(null, false)).toBe(false);
  });
});

describe('a show', () => {
  it('calls its cues as its clock passes them, and ends hidden at its length', () => {
    const s = new Probe(true);
    const cues = heard(s);
    s.update(0.01);
    expect(cues).toEqual(['gain']);
    s.update(0.6);
    expect(cues).toEqual(['gain', 'chestOpen']);
    expect(s.done).toBe(false);
    s.update(5);
    expect(cues).toEqual(['gain', 'chestOpen', 'star']);
    expect(s.time).toBe(1);
    expect(s.done).toBe(true);
    expect(s.visible).toBe(false);
    s.update(1);
    expect(s.drawn[s.drawn.length - 1]).toBe(1);
    expect(s.drawn.length).toBe(3);
  });

  it('skips to its last frame with no more sounds', () => {
    const s = new Probe(true);
    const cues = heard(s);
    s.update(0.1);
    s.finish();
    expect(cues).toEqual(['gain']);
    expect(s.drawn[s.drawn.length - 1]).toBe(1);
    expect(s.done).toBe(true);
    s.finish();
    expect(s.drawn.length).toBe(2);
  });

  it('runs no longer than SHOW_MAX', () => {
    expect(SHOW_MAX).toBe(2.5);
  });
});

describe('the reward layer', () => {
  it('plays one show at a time: the next lands the one playing at once, never a queue', () => {
    const layer = new RewardLayer();
    const cues = heard(layer);
    const a = layer.play(new Probe(false)) as Probe;
    layer.update(0.1);
    const b = layer.play(new Probe(false));
    expect(a.destroyed).toBe(true);
    expect(a.drawn[a.drawn.length - 1]).toBe(1);
    expect(layer.playing).toBe(b);
    expect(layer.children).toEqual([b]);
    layer.update(0.1);
    // a's gain, then b's: a's later cues never sound
    expect(cues).toEqual(['gain', 'gain']);
    layer.update(2);
    expect(layer.playing).toBeNull();
    expect(b.destroyed).toBe(true);
    expect(layer.children.length).toBe(0);
  });

  it('takes the whole page’s taps while a blocking show is up, and a tap skips it', () => {
    const layer = new RewardLayer();
    layer.layout(900, 1600);
    expect(layer.eventMode).toBe('passive');
    const s = layer.play(new Probe(true));
    expect(layer.blocking).toBe(true);
    expect(layer.eventMode).toBe('static');
    expect(layer.hitArea).toEqual(new Rectangle(0, 0, 900, 1600));
    layer.layout(1000, 1700);
    expect(layer.hitArea).toEqual(new Rectangle(0, 0, 1000, 1700));
    layer.emit('pointerdown', undefined as never);
    expect(s.done).toBe(true);
    expect(layer.playing).toBeNull();
    expect(layer.eventMode).toBe('passive');
    expect(layer.hitArea).toBeNull();
  });

  it('lands a light show on any tap of the page, but leaves a blocking one to its own tap', () => {
    const layer = new RewardLayer();
    const light = layer.play(new Probe(false));
    expect(layer.blocking).toBe(false);
    expect(layer.hitArea).toBeNull();
    layer.land();
    expect(light.done).toBe(true);
    const heavy = layer.play(new Probe(true));
    layer.land();
    expect(heavy.done).toBe(false);
    expect(layer.playing).toBe(heavy);
    layer.skip();
    layer.skip();
    layer.land();
    expect(layer.playing).toBeNull();
  });

  it('lays a show out to the page as it starts and as the page changes', () => {
    const sizes: number[][] = [];
    class Sized extends Probe {
      override layout(w: number, h: number): void {
        sizes.push([w, h]);
      }
    }
    const layer = new RewardLayer();
    layer.layout(800, 1400);
    layer.play(new Sized(true));
    layer.layout(800, 1400);
    layer.layout(820, 1400);
    expect(sizes).toEqual([
      [800, 1400],
      [820, 1400],
    ]);
    expect(layer.children[0]).toBeInstanceOf(Container);
  });
});
