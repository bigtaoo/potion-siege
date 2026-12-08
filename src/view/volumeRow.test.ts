// The volume sliders (volumeRow.ts, the moves in game/volumeActions.ts): one slider alone under a
// stand-in finger, then the sliders as the player meets them in the settings panel and the pause
// panel, the save, the mixer and the switch beside each read back.
import './layout/measure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Container, type Rectangle } from 'pixi.js';
import { t } from '../i18n';
import { home } from '../game/homeScreen';
import { openPause } from '../game/pause';
import { englishPage, play, tap, texts, veteran, world, type World } from '../game/testWorld';
import { hasVolume, volumeSlider } from './volumeRow';

beforeAll(englishPage);

/** The last of `a`. */
const lastOf = <T>(a: readonly T[]): T | undefined => a[a.length - 1];

/** The slider's length, read back from its hit area (KNOB 24 and 10 each side past the track). */
const length = (s: Container) => (s.hitArea as Rectangle).width - 2 * 24 - 20;

/** A finger event at `v` along slider `s` (0 its left end, 1 its right). */
function at(s: Container, v: number) {
  const stopped = vi.fn();
  return { global: s.toGlobal({ x: v * length(s), y: 0 }), stopPropagation: stopped, stopped };
}

/** Presses slider `s` at `from`, drags it through `through` and lets go at the last. */
function drag(s: Container, from: number, ...through: number[]) {
  s.emit('pointerdown', at(s, from) as never);
  for (const v of through.slice(0, -1)) s.emit('globalpointermove', at(s, v) as never);
  s.emit('pointerup', at(s, lastOf(through) ?? from) as never);
}

/** The sliders shown under `root`, top first. */
function sliders(root: Container): Container[] {
  const out: Container[] = [];
  const walk = (c: Container): void => {
    if (!c.visible) return;
    if (c.label === 'volume') out.push(c);
    c.children.forEach(walk);
  };
  walk(root);
  return out.sort((a, b) => a.getGlobalPosition().y - b.getGlobalPosition().y);
}

describe('a volume slider', () => {
  it('follows the finger, rounds to hundredths, clamps at both ends and says when it lets go', () => {
    const set = vi.fn();
    const s = volumeSlider(0.5, true, 300, set);
    s.emit('pointerdown', at(s, 0.234) as never);
    s.emit('globalpointermove', at(s, 1.4) as never);
    s.emit('globalpointermove', at(s, -0.3) as never);
    s.emit('pointerup', at(s, 0.8) as never);
    expect(set.mock.calls).toEqual([
      [0.23, false],
      [1, false],
      [0, false],
      [0.8, true],
    ]);
  });

  it('ignores moves and a release that no press on it began', () => {
    const set = vi.fn();
    const s = volumeSlider(0.5, true, 300, set);
    s.emit('globalpointermove', at(s, 0.1) as never);
    s.emit('pointerupoutside', at(s, 0.1) as never);
    expect(set).not.toHaveBeenCalled();
    s.emit('pointerdown', at(s, 0.3) as never);
    s.emit('pointerupoutside', at(s, 0.6) as never);
    s.emit('pointerup', at(s, 0.9) as never);
    expect(set.mock.calls).toEqual([
      [0.3, false],
      [0.6, true],
    ]);
  });

  it('keeps its press and tap from reaching what lies under it', () => {
    const s = volumeSlider(0.5, true, 300, () => {});
    const down = at(s, 0.5);
    s.emit('pointerdown', down as never);
    const tapped = at(s, 0.5);
    s.emit('pointertap', tapped as never);
    expect(down.stopped).toHaveBeenCalled();
    expect(tapped.stopped).toHaveBeenCalled();
  });

  it('comes only with the music and effects switches', () => {
    expect(hasVolume('music')).toBe(true);
    expect(hasVolume('sfx')).toBe(true);
    expect(hasVolume('shake')).toBe(false);
    expect(hasVolume('hints')).toBe(false);
  });
});

/** The settings panel on the home screen. */
function settings(w: World = world()): World {
  w.game.homeUi.tab = 'battle';
  home(w.game);
  tap(w.stage, t('sound.settings'));
  return w;
}

describe.each([
  ['the settings panel', (w: World) => settings(w)],
  [
    'the pause panel',
    (w: World) => {
      play(w);
      openPause(w.game);
      return w;
    },
  ],
])('the sliders in %s', (_, open) => {
  it('shows one under music and one under the effects, at the saved volumes', () => {
    const save = veteran();
    save.sound.musicVol = 0.25;
    save.sound.sfxVol = 0.75;
    const w = open(world(save));
    const [music, sfx] = sliders(w.stage);
    expect(sliders(w.stage)).toHaveLength(2);
    expect(texts(w.stage)).toEqual(expect.arrayContaining([t('sound.music'), t('sound.sfx')]));
    // the knob is the slider's last child, centred at the volume along the track
    const knobAt = (s: Container) => {
      const b = lastOf(s.children)!.getLocalBounds();
      return b.x + b.width / 2;
    };
    expect(knobAt(music)).toBeCloseTo(0.25 * length(music));
    expect(knobAt(sfx)).toBeCloseTo(0.75 * length(sfx));
  });

  it('turns the music down at once while dragging, and writes the save only when the finger lets go', () => {
    const w = open(world());
    const prefs = vi.spyOn(w.game.audio, 'prefs');
    const [music] = sliders(w.stage);
    music.emit('pointerdown', at(music, 0.4) as never);
    expect(w.game.save.sound.musicVol).toBe(0.4);
    expect(prefs).toHaveBeenLastCalledWith(expect.objectContaining({ musicVol: 0.4 }));
    expect(w.save().sound.musicVol).toBe(1);
    music.emit('pointerup', at(music, 0.3) as never);
    expect(w.save().sound.musicVol).toBe(0.3);
    expect(w.save().sound.music).toBe(true);
    // the panel came up again with the slider where it was let go
    expect(sliders(w.stage)[0]).not.toBe(music);
  });

  it('plays a tap at the new loudness when the effects slider lets go, and none while it moves', () => {
    const w = open(world());
    const play = vi.spyOn(w.game.audio, 'play');
    const [, sfx] = sliders(w.stage);
    sfx.emit('pointerdown', at(sfx, 0.5) as never);
    sfx.emit('globalpointermove', at(sfx, 0.6) as never);
    expect(play).not.toHaveBeenCalled();
    sfx.emit('pointerup', at(sfx, 0.6) as never);
    expect(play).toHaveBeenCalledWith('tap');
    expect(w.save().sound.sfxVol).toBe(0.6);
  });

  it('keeps the switch as the one-tap mute, the volume kept under it, and a drag up from muted turns it on', () => {
    const w = open(world());
    drag(sliders(w.stage)[0], 0.5, 0.5);
    tap(w.stage, t('sound.music'));
    expect(w.save().sound).toMatchObject({ music: false, musicVol: 0.5 });
    tap(w.stage, t('sound.music'));
    expect(w.save().sound).toMatchObject({ music: true, musicVol: 0.5 });
    tap(w.stage, t('sound.music'));
    drag(sliders(w.stage)[0], 0.2, 0.7);
    expect(w.save().sound).toMatchObject({ music: true, musicVol: 0.7 });
  });

  it('drags to nothing without muting: the switch stays on at volume 0', () => {
    const w = open(world());
    drag(sliders(w.stage)[1], 0.5, 0);
    expect(w.save().sound).toMatchObject({ sfx: true, sfxVol: 0 });
  });
});
