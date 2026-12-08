// The sound part of the save: music and sound effects each with a mute (the one-tap switch) and
// a volume from 0 to 1 (the slider), the screen shake, the vibration and the idle hints, and the
// play and access switches beside them (auto-merge, colorblind marks, big text), all off at first. Saves
// from before the sliders only had the switches: they read at full volume with their switch kept,
// so a player who had turned music off still hears none and one who had it on hears it as before.

/** The settings' sound and comfort choices. */
export interface SoundSave {
  /** Music on: the switch, which keeps the volume for when it comes back on. */
  music: boolean;
  /** Sound effects on. */
  sfx: boolean;
  /** Music volume, 0 to 1, as the slider shows it; the mixer squares it (audio/mix.ts). */
  musicVol: number;
  /** Sound effects volume, 0 to 1. */
  sfxVol: number;
  /** Screen shake: null follows the system's reduced motion (view/media.ts). */
  shake: boolean | null;
  /** Vibration where the device has it. */
  haptics: boolean;
  /** The hints that come up when the player stands still past the first battles (game/homeIdle.ts). */
  hints: boolean;
  /** A full grid merges its lowest pair on its own (game/autoMerge.ts), once stage 5 is cleared. */
  autoMerge: boolean;
  /** Each potion wears its element's shape on a badge, not just its colour (view/kindBadge.ts). */
  colorblind: boolean;
  /** The small words a size up (view/ui.ts textScale). */
  bigText: boolean;
}

/** Which volume a slider sets. */
export type VolumeKind = 'music' | 'sfx';

/** The field a volume lives in. */
export const VOLUME_FIELD = { music: 'musicVol', sfx: 'sfxVol' } as const satisfies Record<VolumeKind, keyof SoundSave>;

/** A new player's sound: everything on, full volume, shake as the system says. */
export function newSound(): SoundSave {
  return { music: true, sfx: true, musicVol: 1, sfxVol: 1, shake: null, haptics: true, hints: true, autoMerge: false, colorblind: false, bigText: false };
}

/** A volume kept to 0..1 and to two places, so a stored slider reads back where it stood. */
export function volume(v: unknown, fallback = 1): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
}

/** Reads the stored sound, broken fields falling back to a new player's. */
export function parseSound(data: unknown): SoundSave {
  const s = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  return {
    music: s.music !== false,
    sfx: s.sfx !== false,
    musicVol: volume(s.musicVol),
    sfxVol: volume(s.sfxVol),
    shake: typeof s.shake === 'boolean' ? s.shake : null,
    haptics: s.haptics !== false,
    hints: s.hints !== false,
    autoMerge: s.autoMerge === true,
    colorblind: s.colorblind === true,
    bigText: s.bigText === true,
  };
}

/** Sets a volume from the slider. Dragging it up from nothing turns the sound back on, and to
 *  nothing leaves the switch alone, so the mute keeps meaning "off by choice". */
export function setVolume(s: SoundSave, which: VolumeKind, v: number): void {
  const vol = volume(v, s[VOLUME_FIELD[which]]);
  s[VOLUME_FIELD[which]] = vol;
  if (vol > 0) s[which] = true;
}
