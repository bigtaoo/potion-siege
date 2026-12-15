// The sound files' side of the engine, in a chunk of its own: engine.ts imports it at game_ready
// (GameAudio.ready), so the main chunk carries none of the list, the fetching or the decoding.
// It says which sounds have a file, fetches and decodes them (fileBank.ts) in the order the engine
// needs them, and hands each buffer back; and it loads the reaction clips (samples.ts).

import { FILE_PEAK, loopIn, MUSIC_FILES, musicFileUrl, SFX_FILES, sfxFileUrl, synthOn } from './audioFiles';
import { FileBank, type FileKey } from './fileBank';
import { FOLLOWS } from './musicPlan';
import { SAMPLE_IDS, type SampleId } from './samples';
import { SFX_META, type SfxId } from './sfxMeta';
import type { TrackId } from './tracks';

/** What the engine shares with the files: its effects, clips and loops (a decoded effect or clip
 *  goes straight in), the loop wanted now (else the one playing), where a decoded loop goes, and
 *  its render queue, kicked when a file failed for good (its sound is synthesized instead). */
export interface FileHost {
  sfx: Map<SfxId, AudioBuffer>;
  clips: Map<SampleId, AudioBuffer>;
  tracks: Map<TrackId, AudioBuffer>;
  lead(): TrackId | null;
  keepTrack(id: TrackId, buf: AudioBuffer): void;
  readonly queue: { kick(): void };
}

/** The engine's view of the files once this chunk is in. */
export interface FileSide {
  /** Whether sounds without a file may still be synthesized on this platform (synthOn). */
  readonly synth: boolean;
  /** The effect plays from its file (listed and not given up). */
  sfx(id: SfxId): boolean;
  music(id: TrackId): boolean;
  /** The level an effect's file plays at: that of its recipe (a rendered effect has it built in). */
  gain(id: SfxId): number;
  /** Where a loop from a file plays inside it (a synthesized loop plays whole: undefined). */
  loop(id: TrackId | null): readonly [number, number] | undefined;
  /** Lets go of the loops from files that are not wanted, playing or next after either (their
   *  bytes stay, so they decode again quickly). */
  trim(tracks: Map<TrackId, AudioBuffer>, want: TrackId | null, playing: TrackId | null): void;
  /** The context is made: the files decode into it and the clips load. */
  attach(ctx: BaseAudioContext): void;
  kick(): void;
}

/** The files' side, decoding into `ctx` when the context exists already. */
export function fileAudio(platform: string, host: FileHost, ctx: BaseAudioContext | null): FileSide {
  const url = (key: FileKey): string => (key.startsWith('sfx:') ? sfxFileUrl(key.slice(4) as SfxId) : musicFileUrl(key.slice(6) as TrackId));
  const sfx = (id: SfxId): boolean => SFX_FILES.includes(id) && !bank.gaveUp(`sfx:${id}`);
  const ranges = new Map<TrackId, readonly [number, number]>();
  const music = (id: TrackId): boolean => MUSIC_FILES[id] !== undefined && !bank.gaveUp(`music:${id}`);
  // Whether the context exists (the first tap). Loops wait for it: none can play before it, and a
  // loop is ~380 KB, which at game_ready would share the line with the art the first battle draws.
  let live = false;
  // the effects first, then (once the context exists) the loop wanted, and the one most likely
  // after it once the wanted one is in; the other loops load when they are wanted
  const wants = (): FileKey[] => {
    const out: FileKey[] = [];
    for (const id of SFX_FILES) if (!host.sfx.has(id)) out.push(`sfx:${id}`);
    const lead = host.lead();
    if (!live || !lead) return out;
    if (music(lead) && !host.tracks.has(lead)) out.push(`music:${lead}`);
    const next = FOLLOWS[lead][0];
    if ((host.tracks.has(lead) || !music(lead)) && music(next) && !host.tracks.has(next)) out.push(`music:${next}`);
    return out;
  };
  const got = (key: FileKey, buf: AudioBuffer): void => {
    if (key.startsWith('sfx:')) return void host.sfx.set(key.slice(4) as SfxId, buf);
    const id = key.slice(6) as TrackId;
    ranges.set(id, loopIn(MUSIC_FILES[id] ?? buf.duration));
    host.keepTrack(id, buf);
  };
  const bank = new FileBank(wants, url, got, () => host.queue.kick());
  bank.open();
  const attach = (ctx: BaseAudioContext): void => {
    live = true;
    bank.attach(ctx);
    loadSamples(ctx, (id, buf) => host.clips.set(id, buf));
  };
  if (ctx) attach(ctx);
  return {
    synth: synthOn(platform),
    sfx,
    music,
    gain: (id) => (sfx(id) ? (SFX_META[id].gain * 0.9) / FILE_PEAK : 1),
    loop: (id) => (id ? ranges.get(id) : undefined),
    trim: (tracks, want, playing) => {
      const near = new Set([want, playing, ...[want, playing].map((t) => (t ? FOLLOWS[t][0] : null))]);
      for (const t of [...tracks.keys()]) if (ranges.has(t) && !near.has(t)) tracks.delete(t);
    },
    attach,
    kick: () => bank.kick(),
  };
}

/** Where a clip is served. */
export const sampleUrl = (id: SampleId, base: string = import.meta.env.BASE_URL): string => `${base}sfx/${id}.mp3`;

/** Fetches and decodes every clip, handing each to `done` as it comes in; a clip that fails is
 *  left out (the game is only quieter). */
export function loadSamples(ctx: BaseAudioContext, done: (id: SampleId, buf: AudioBuffer) => void): void {
  for (const id of SAMPLE_IDS) {
    let req: Promise<Response>;
    try {
      req = fetch(sampleUrl(id));
    } catch {
      continue;
    }
    req
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => done(id, buf))
      .catch(() => {});
  }
}
