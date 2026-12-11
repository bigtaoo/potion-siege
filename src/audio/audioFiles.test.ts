// The sound files' manifest (audioFiles.ts): where each file is served, when synthesis may still
// stand in, and where a loop sits inside its padded file.

import { describe, expect, it } from 'vitest';
import { allFiles, LOOP_PAD, loopIn, MUSIC_FILES, musicFileUrl, SFX_FILES, sfxFileUrl, synthOn } from './audioFiles';
import { SFX_IDS } from './sfxMeta';
import { TRACK_IDS } from './tracks';

const everyLoop = Object.fromEntries(TRACK_IDS.map((id) => [id, 30]));

describe('the sound files', () => {
  it('serves an effect from sfx/ and a loop from music/, under the build base', () => {
    expect(sfxFileUrl('tap', '/')).toBe('/sfx/tap.mp3');
    expect(musicFileUrl('boss', './')).toBe('./music/boss.mp3');
    expect(sfxFileUrl('win')).toBe(`${import.meta.env.BASE_URL}sfx/win.mp3`);
    expect(musicFileUrl('victory')).toBe(`${import.meta.env.BASE_URL}music/victory.mp3`);
  });

  it('lists only files that are on disk', () => {
    const sfx = Object.keys(import.meta.glob('../../public/sfx/*', { query: '?url' }));
    const music = Object.keys(import.meta.glob('../../public/music/*', { query: '?url' }));
    for (const id of SFX_FILES) expect(sfx, id).toContain(`../../public/${sfxFileUrl(id, '')}`);
    for (const id of Object.keys(MUSIC_FILES) as (keyof typeof MUSIC_FILES)[]) {
      expect(music, id).toContain(`../../public/${musicFileUrl(id, '')}`);
      expect(MUSIC_FILES[id]).toBeGreaterThan(0);
    }
  });

  it('is complete only with every effect and every loop', () => {
    expect(allFiles(SFX_IDS, everyLoop)).toBe(true);
    expect(allFiles(SFX_IDS.slice(1), everyLoop)).toBe(false);
    expect(allFiles(SFX_IDS, { ...everyLoop, defeat: undefined })).toBe(false);
    expect(allFiles([], {})).toBe(false);
  });

  it('synthesizes what has no file everywhere, except on Playgama once every file is in', () => {
    expect(synthOn('web', true)).toBe(true);
    expect(synthOn('crazygames', true)).toBe(true);
    expect(synthOn('playgama', false)).toBe(true);
    expect(synthOn('playgama', true)).toBe(false);
    expect(synthOn('playgama')).toBe(!allFiles());
  });

  it('plays a loop from after its head pad for its own length', () => {
    expect(loopIn(12)).toEqual([LOOP_PAD, LOOP_PAD + 12]);
  });
});
