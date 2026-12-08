// The music loops, composed in code (src/audio/songs) and rendered into one mono buffer each.
// Every note is written with wrap-around and the reverb runs over the loop twice, so the end
// flows into the start without a seam.

import { loopReverb, master, Svf } from './dsp';
import type { Song } from './songKit';
import { BATTLE, BATTLE_2 } from './songs/battle';
import { BOSS } from './songs/boss';
import { DEFEAT, VICTORY } from './songs/endings';
import { WORKSHOP, WORKSHOP_2 } from './songs/workshop';

export type TrackId = 'workshop' | 'workshop2' | 'battle' | 'battle2' | 'boss' | 'victory' | 'defeat';
export const TRACK_IDS: readonly TrackId[] = ['workshop', 'workshop2', 'battle', 'battle2', 'boss', 'victory', 'defeat'];

/** Music is rendered at a modest rate: it is soft and mono, and it halves the work. */
export const MUSIC_RATE = 22050;

export const SONGS: Record<TrackId, Song> = {
  workshop: WORKSHOP,
  workshop2: WORKSHOP_2,
  battle: BATTLE,
  battle2: BATTLE_2,
  boss: BOSS,
  victory: VICTORY,
  defeat: DEFEAT,
};

/** The loop's length in seconds: whole bars of 4/4. */
export function songLength(id: TrackId): number {
  const s = SONGS[id];
  return (s.chords.length * 4 * 60) / s.bpm;
}

/** Renders a seamless loop of the track. */
export function renderMusic(id: TrackId, sr = MUSIC_RATE): Float32Array {
  const song = SONGS[id];
  const out = new Float32Array(Math.round(songLength(id) * sr));
  song.render(out, sr, 60 / song.bpm);
  // the first-order high-pass keeps the sum centred; run twice over the loop for continuity
  const hp = new Svf(sr, 30);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < out.length; i++) {
    const v = hp.step(out[i]).hp;
    if (pass === 1) out[i] = v;
  }
  const [size, mix] = song.room;
  const wet = loopReverb(out, sr, size, 0.45);
  for (let i = 0; i < out.length; i++) out[i] += wet[i] * mix;
  return master(out, 0.85, 1.4);
}
