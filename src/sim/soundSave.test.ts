import { describe, expect, it } from 'vitest';
import { newSound, parseSound, setVolume, volume } from './soundSave';

describe('the sound save', () => {
  it('a new player has everything on at full volume', () => {
    expect(newSound()).toEqual({
      music: true, sfx: true, musicVol: 1, sfxVol: 1, shake: null, haptics: true, hints: true, autoMerge: false, colorblind: false, bigText: false,
    });
  });

  it('an old save with only the switches keeps them and plays at full volume: as loud as before', () => {
    expect(parseSound({ music: false, sfx: true, shake: true, haptics: false, hints: true })).toEqual({
      music: false, sfx: true, musicVol: 1, sfxVol: 1, shake: true, haptics: false, hints: true, autoMerge: false, colorblind: false, bigText: false,
    });
    expect(parseSound({ music: true, sfx: false })).toMatchObject({ music: true, sfx: false, musicVol: 1, sfxVol: 1 });
  });

  it('reads stored volumes, and broken ones as full', () => {
    expect(parseSound({ musicVol: 0.35, sfxVol: 0 })).toMatchObject({ musicVol: 0.35, sfxVol: 0 });
    expect(parseSound({ musicVol: 'loud', sfxVol: NaN })).toMatchObject({ musicVol: 1, sfxVol: 1 });
    expect(parseSound({ musicVol: 7, sfxVol: -2 })).toMatchObject({ musicVol: 1, sfxVol: 0 });
    expect(parseSound(null)).toEqual(newSound());
    expect(parseSound('x')).toEqual(newSound());
  });

  it('reads the play and access switches, anything but true as off', () => {
    expect(parseSound({ autoMerge: true, colorblind: true, bigText: true })).toMatchObject({ autoMerge: true, colorblind: true, bigText: true });
    expect(parseSound({ autoMerge: 1, colorblind: 'yes' })).toMatchObject({ autoMerge: false, colorblind: false, bigText: false });
  });

  it('a volume is kept to two places', () => {
    expect(volume(0.123456)).toBe(0.12);
    expect(volume(undefined, 0.5)).toBe(0.5);
  });

  it('the slider sets the volume; up from nothing turns a muted sound on, down to nothing leaves the switch', () => {
    const s = newSound();
    s.music = false;
    setVolume(s, 'music', 0);
    expect([s.music, s.musicVol]).toEqual([false, 0]);
    setVolume(s, 'music', 0.6);
    expect([s.music, s.musicVol]).toEqual([true, 0.6]);
    setVolume(s, 'sfx', 0);
    expect([s.sfx, s.sfxVol]).toEqual([true, 0]);
    setVolume(s, 'sfx', Infinity);
    expect(s.sfxVol).toBe(0);
  });
});
