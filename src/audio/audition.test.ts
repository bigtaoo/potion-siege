import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHEST_OPEN, starCue, UNLOCK, UPGRADE } from './cues';
import type { GameAudio } from './engine';
import { FakeContext, FakeDoc, FakeWorker, lastOf } from './fakeAudio';
import { SONGS, TRACK_IDS } from './music';
import { SAMPLE_IDS } from './samples';
import { SFX_IDS } from './sfx';

/** Just enough of an element for the audition page's buttons, boxes and sliders. */
class El {
  readonly children: El[] = [];
  readonly classes = new Set<string>();
  innerHTML = '';
  textContent = '';
  value = '';
  private small?: El;
  private readonly heard: Record<string, (() => void)[]> = {};
  readonly classList = {
    add: (c: string) => this.classes.add(c),
    remove: (c: string) => this.classes.delete(c),
    toggle: (c: string, on: boolean) => (on ? this.classes.add(c) : this.classes.delete(c)),
  };
  append(...els: (El | string)[]): void {
    for (const e of els) if (typeof e !== 'string') this.children.push(e);
  }
  addEventListener(type: 'click' | 'input', fn: () => void): void {
    (this.heard[type] ??= []).push(fn);
  }
  click(): void {
    for (const fn of this.heard.click ?? []) fn();
  }
  /** Moves a range input to `v` (0-100). */
  slide(v: number): void {
    this.value = String(v);
    for (const fn of this.heard.input ?? []) fn();
  }
  querySelector(_sel: 'small'): El {
    return (this.small ??= new El());
  }
}

let boxes: Record<string, El>;
let audio: GameAudio;

beforeEach(async () => {
  vi.useFakeTimers();
  boxes = Object.fromEntries(['ui', 'reward', 'hit', 'battle', 'music', 'ducks', 'toggles', 'volumes', 'status'].map((k) => [k, new El()]));
  const doc = Object.assign(new FakeDoc(), {
    createElement: () => new El(),
    querySelector: (sel: string) => boxes[/data-group="(\w+)"/.exec(sel)![1]],
    getElementById: (id: string) => boxes[id],
  });
  const win: { AudioContext: typeof FakeContext; __audio?: GameAudio } = { AudioContext: FakeContext };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => fn());
  vi.resetModules();
  await import('./audition');
  audio = win.__audio!;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  FakeContext.made = [];
  FakeWorker.made = [];
});

/** The ids the music spy was asked for, in order. */
const asked = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map(([id]) => id);

describe('the audition page: effects', () => {
  it('lays out a button per sound in its group, and a burst under the hits', () => {
    expect(['ui', 'reward', 'hit', 'battle'].map((k) => boxes[k].children.length)).toEqual([6, 6, 13, 8]);
    expect(boxes.ui.children[0].innerHTML).toContain('Tap');
  });

  it('a sound button plays its sound through the engine', () => {
    const cue = vi.spyOn(audio, 'cue');
    boxes.battle.children[0].click();
    expect(cue).toHaveBeenCalledWith({ id: 'kill' });
  });

  it('has every effect on a button of its own, the light, mercury and thorn hits among them', () => {
    const cue = vi.spyOn(audio, 'cue');
    for (const k of ['ui', 'reward', 'battle']) boxes[k].children.forEach((b) => b.click());
    // all of the hits but the burst at the end
    boxes.hit.children.slice(0, -1).forEach((b) => b.click());
    const ids = cue.mock.calls.map(([c]) => c.id);
    expect(new Set(ids)).toEqual(new Set(SFX_IDS));
    expect(ids).toEqual(expect.arrayContaining(['hitLight', 'hitMetal', 'hitVine']));
  });

  it('plays the reward cues S07 uses, the three stars each a step higher', () => {
    const cue = vi.spyOn(audio, 'cue');
    boxes.reward.children.forEach((b) => b.click());
    expect(cue.mock.calls.map(([c]) => c)).toEqual([CHEST_OPEN, UPGRADE, UNLOCK, starCue(0), starCue(1), starCue(2)]);
  });

  it('the burst plays two hits and two kills a frame for sixty frames', () => {
    const play = vi.spyOn(audio, 'play');
    lastOf(boxes.hit.children)!.click();
    expect(play).toHaveBeenCalledTimes(240);
    expect(play.mock.calls.filter(([id]) => id === 'kill')).toHaveLength(120);
  });
});

describe('the audition page: music', () => {
  it('has a button per loop, each saying its tempo, then stop and the whole battle', () => {
    expect(boxes.music.children).toHaveLength(TRACK_IDS.length + 2);
    TRACK_IDS.forEach((id, i) => expect(boxes.music.children[i].innerHTML).toContain(`${SONGS[id].bpm} BPM`));
  });

  it('the music buttons switch the loop and light the one playing; stop lights none', () => {
    const music = vi.spyOn(audio, 'music');
    const buttons = boxes.music.children.slice(0, TRACK_IDS.length + 1);
    const lit = () => buttons.map((b) => b.classes.has('on'));
    buttons[TRACK_IDS.indexOf('boss')].click();
    expect(music).toHaveBeenLastCalledWith('boss');
    expect(lit()).toEqual([...TRACK_IDS.map((id) => id === 'boss'), false]);
    lastOf(buttons)!.click();
    expect(music).toHaveBeenLastCalledWith(null);
    expect(lit().some(Boolean)).toBe(false);
  });

  it('plays a whole battle: battle, the boss eight seconds in, the victory eight after; a tap ends it', () => {
    const music = vi.spyOn(audio, 'music');
    const whole = lastOf(boxes.music.children)!;
    whole.click();
    vi.advanceTimersByTime(8000);
    vi.advanceTimersByTime(8000);
    expect(asked(music)).toEqual(['battle', 'boss', 'victory']);
    expect(boxes.music.children[TRACK_IDS.indexOf('victory')].classes.has('on')).toBe(true);
    whole.click();
    boxes.music.children[0].click();
    vi.advanceTimersByTime(20000);
    expect(asked(music).slice(3)).toEqual(['battle', 'workshop']);
  });

  it('the duck buttons start the battle loop when nothing plays, and dip the music under a ducking cue', () => {
    const music = vi.spyOn(audio, 'music');
    const cue = vi.spyOn(audio, 'cue');
    const [bomb, reaction] = boxes.ducks.children;
    bomb.click();
    expect(music).toHaveBeenCalledWith('battle');
    expect(cue).toHaveBeenLastCalledWith({ id: 'blast', duck: true });
    reaction.click();
    expect(cue).toHaveBeenLastCalledWith({ id: SAMPLE_IDS[0], duck: true });
  });
});

describe('the audition page: switches and volumes', () => {
  it('the toggles flip the player prefs and their label', () => {
    const [musicT, sfxT] = boxes.toggles.children;
    expect(musicT.classes.has('on')).toBe(true);
    musicT.click();
    expect([audio.mix.music, audio.mix.sfx]).toEqual([false, true]);
    expect(musicT.classes.has('on')).toBe(false);
    expect(musicT.querySelector('small').textContent).toMatch(/OFF$/);
    sfxT.click();
    musicT.click();
    expect([audio.mix.music, audio.mix.sfx]).toEqual([true, false]);
    expect(musicT.querySelector('small').textContent).toMatch(/ON$/);
  });

  it('the volume sliders set the music and effects volumes and say them; a mute keeps the volume', () => {
    const [musicL, sfxL] = boxes.volumes.children;
    const [slider, shown] = musicL.children;
    slider.slide(40);
    expect(audio.mix.musicVol).toBe(0.4);
    expect(shown.textContent).toBe('40%');
    sfxL.children[0].slide(5);
    expect([audio.mix.musicVol, audio.mix.sfxVol]).toEqual([0.4, 0.05]);
    boxes.toggles.children[0].click();
    expect([audio.mix.music, audio.mix.musicVol]).toEqual([false, 0.4]);
  });

  it('the ad button silences the game for three seconds', () => {
    const ad = boxes.toggles.children[2];
    ad.click();
    expect([audio.mix.ad, ad.classes.has('on')]).toEqual([true, true]);
    vi.advanceTimersByTime(3000);
    expect([audio.mix.ad, ad.classes.has('on')]).toEqual([false, false]);
  });

  it('shows the engine state and how many sounds are in', () => {
    vi.advanceTimersByTime(300);
    expect(boxes.status.textContent).toContain('none');
    expect(boxes.status.textContent).toContain(`0/${SFX_IDS.length}`);
  });
});
