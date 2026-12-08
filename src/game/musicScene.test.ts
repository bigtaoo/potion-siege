import { describe, expect, it } from 'vitest';
import type { Battle } from '../sim/battle';
import { sceneTrack, type SceneState } from './musicScene';

/** A battle as the scene reads it: its stage, its result and the kinds on the field. */
const battle = (stage: number, kinds: string[] = [], result: Battle['result'] = null): Battle =>
  ({ setup: { stage }, result, enemies: kinds.map((kind) => ({ kind })) }) as unknown as Battle;

const at = (s: Partial<SceneState>): SceneState => ({ home: false, battle: null, ended: false, runs: 0, ...s });

describe('the tune for the scene', () => {
  it('the workshop on the menus and the title, its other tune after an odd number of battles', () => {
    expect(sceneTrack(at({ home: true }))).toBe('workshop');
    expect(sceneTrack(at({ home: true, runs: 3 }))).toBe('workshop2');
    expect(sceneTrack(at({ battle: null }))).toBe('workshop');
    expect(sceneTrack(at({ home: true, battle: battle(3) }))).toBe('workshop');
  });

  it('a battle plays its loop, the other one on even stages', () => {
    expect(sceneTrack(at({ battle: battle(1, ['grunt']) }))).toBe('battle');
    expect(sceneTrack(at({ battle: battle(4, ['grunt']) }))).toBe('battle2');
  });

  it('the boss theme from the moment a boss walks on, and on past its death', () => {
    const b = battle(5, ['grunt']);
    expect(sceneTrack(at({ battle: b }))).toBe('battle');
    b.enemies.push({ kind: 'clock' } as Battle['enemies'][number]);
    expect(sceneTrack(at({ battle: b }))).toBe('boss');
    b.enemies.length = 0;
    expect(sceneTrack(at({ battle: b }))).toBe('boss');
    expect(sceneTrack(at({ battle: battle(5, ['grunt']) }))).toBe('battle');
  });

  it('the result screen plays victory or defeat, and nothing for a battle left without one', () => {
    expect(sceneTrack(at({ battle: battle(2, [], 'won'), ended: true }))).toBe('victory');
    expect(sceneTrack(at({ battle: battle(2, ['clock'], 'lost'), ended: true }))).toBe('defeat');
    expect(sceneTrack(at({ battle: battle(2), ended: true }))).toBeNull();
  });
});
