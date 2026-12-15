// The sounds served as files, by name: an effect at public/sfx/<id>.mp3, a loop at
// public/music/<id>.mp3, both made by tools/audio_files.sh. Playgama's rule 3.3.2 takes only
// recorded or produced audio shipped as mp3 or ogg, never sound synthesized in code. A sound listed
// here is fetched after game_ready and never synthesized; one not listed yet is still rendered from
// its recipe (sfx.ts, music.ts) until its file comes, except where synthOn() says no.

import { SFX_IDS, type SfxId } from './sfxMeta';
import { TRACK_IDS, type TrackId } from './tracks';

/** Seconds of wrap-around before and after each loop in its file: the head holds the loop's last
 *  LOOP_PAD seconds and the tail its first, and the loop plays from LOOP_PAD to LOOP_PAD + its
 *  length. Whatever delay the browser's mp3 decoder adds at the start, the seam lands inside the
 *  wrapped part, so it stays clean. */
export const LOOP_PAD = 0.5;

/** The peak tools/audio_files.sh levels each effect to (−3 dB). A synthesized effect peaks at
 *  0.9 × its gain (sfx.ts), so a file plays at gain × 0.9 / FILE_PEAK to sit at the same level. */
export const FILE_PEAK = 0.708;

/** The effects that have a file: all of them, made by tools/game_sfx.sh (2026-12-15). A new SfxId
 *  needs its public/sfx/<id>.mp3 before it goes in SFX_IDS (the audio tests look for each file). */
export const SFX_FILES: readonly SfxId[] = SFX_IDS;

/** The loops that have a file, with the loop's own length in seconds (without the pads), as
 *  tools/audio_files.sh prints it: all seven, CC0 tracks from OpenGameArt (2026-12-15; sources in
 *  ref/design/sound-list.md). Each whole recording is its loop. */
export const MUSIC_FILES: Partial<Record<TrackId, number>> = {
  workshop: 96.0,
  workshop2: 122.1818,
  battle: 64.0,
  battle2: 108.0,
  boss: 62.439,
  victory: 67.7647,
  defeat: 60.0,
};

export const sfxFileUrl = (id: SfxId, base: string = import.meta.env.BASE_URL): string => `${base}sfx/${id}.mp3`;
export const musicFileUrl = (id: TrackId, base: string = import.meta.env.BASE_URL): string => `${base}music/${id}.mp3`;

/** Every effect and every loop has its file. */
export function allFiles(sfx: readonly SfxId[] = SFX_FILES, music: Partial<Record<TrackId, number>> = MUSIC_FILES): boolean {
  return SFX_IDS.every((id) => sfx.includes(id)) && TRACK_IDS.every((id) => music[id] !== undefined);
}

/** Whether a sound without a file (not listed, or its file failed) may still be synthesized:
 *  everywhere while files are missing; on Playgama no longer once every file is in (rule 3.3.2),
 *  where a file that fails to load is silence instead. */
export function synthOn(platform: string, complete: boolean = allFiles()): boolean {
  return platform !== 'playgama' || !complete;
}

/** Where a sound's file is played from: the loop's start and end inside its file. */
export const loopIn = (len: number): readonly [number, number] => [LOOP_PAD, LOOP_PAD + len];
