// The runes a battle dropped, shown on the way home (runeShow.ts): every stone with its kind and
// tier, the shards a full bag gave back, inside SHOW_MAX, its sound on the first stone.
import '../layout/measure';
import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { texts } from '../../game/testWorld';
import type { RuneDrop } from '../../sim/runeRoll';
import { runeOf } from '../../sim/runeCodes';
import { rt } from '../runes/text';
import { RUNE_BEATS, RuneShow } from './runeShow';
import { SHOW_MAX, type RewardCue } from './show';

function playOut(s: RuneShow): RewardCue[] {
  const out: RewardCue[] = [];
  s.sound = (c) => out.push(c);
  for (let i = 0; i < 200 && !s.done; i++) s.update(1 / 30);
  return out;
}

/** The show's cue list, protected in Show: read here only to pin when the first sound plays. */
const cuesOf = (s: RuneShow) => (s as unknown as { cues: { at: number }[] }).cues;

describe('the rune drop show', () => {
  it('names one rune, its kind and tier, and ends inside SHOW_MAX on its sound', () => {
    const s = new RuneShow([{ rune: runeOf(3, 2), row: 0 }], false);
    const words = texts(s);
    expect(words).toContain(rt('got'));
    expect(words).toContain(rt('hunter'));
    expect(words).toContain(t('cards.rarity.epic'));
    expect(words).toContain(t('reveal.skip'));
    expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
    expect(cuesOf(s)[0].at).toBe(RUNE_BEATS.first);
    expect(playOut(s)).toEqual(['unlock']);
    expect(s.done).toBe(true);
  });

  it('counts many in rows, dims one a full bag took back and says the shards it gave', () => {
    const drops: RuneDrop[] = Array.from({ length: 8 }, (_, i) => ({ rune: runeOf(i % 6, 1), row: 1 }));
    drops.push({ rune: runeOf(0, 0), row: 1, gone: runeOf(0, 0), shards: 5 });
    const s = new RuneShow(drops, true);
    const words = texts(s);
    expect(words).toContain(rt('gotMany', { n: 9 }));
    expect(words).toContain(rt('gone', { n: 5 }));
    expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
    expect(cuesOf(s)[0].at).toBe(0);
    s.layout(1920, 1080);
    playOut(s);
    expect(s.done).toBe(true);
  });
});
