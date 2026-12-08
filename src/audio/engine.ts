// The game's sound: Web Audio buses for music and effects, the synthesized buffers (rendered in
// a worker, renderQueue.ts), the loops (musicDeck.ts), and everything that silences it — the
// player's volumes and mutes, ads, the portal's mute and a hidden tab. Nothing starts before the
// first tap or key (autoplay).

import type { BattleEvent } from '../sim/types';
import { battleCues, type Cue } from './cues';
import { Mix, Throttle, type SoundPrefs } from './mix';
import { MUSIC_RATE, type TrackId } from './tracks';
import { MusicDeck } from './musicDeck';
import { FOLLOWS, keepNow, spare } from './musicPlan';
import type { RenderDone, RenderJob } from './render.worker';
import { RenderQueue } from './renderQueue';
import { isSample, loadSamples, SAMPLES, type SampleId } from './samples';
import { SFX_IDS, SFX_META, type SfxId } from './sfxMeta';

const SFX_RATE = 44100;
/** The music sits under the effects. */
const MUSIC_LEVEL = 0.5;

export class GameAudio {
  readonly mix = new Mix();
  private ctx: AudioContext | null = null;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private readonly sfx = new Map<SfxId, AudioBuffer>();
  private readonly clips = new Map<SampleId, AudioBuffer>();
  private readonly tracks = new Map<TrackId, AudioBuffer>();
  private readonly throttle = new Throttle();
  private want: TrackId | null = null;
  private deck: MusicDeck | null = null;
  private readonly queue = new RenderQueue(
    () => this.nextJob(),
    (d) => this.store(d),
  );

  /** Listens for the first gesture (which creates the context) and for the tab hiding. */
  attach(doc: Document = document): void {
    const gesture = () => this.unlock();
    for (const type of ['pointerdown', 'touchend', 'keydown']) doc.addEventListener(type, gesture, { capture: true, passive: true });
    doc.addEventListener('visibilitychange', () => {
      this.mix.hidden = doc.visibilityState === 'hidden';
      this.sync();
    });
  }

  prefs(p: SoundPrefs): void {
    this.mix.music = p.music;
    this.mix.sfx = p.sfx;
    this.mix.musicVol = p.musicVol ?? 1;
    this.mix.sfxVol = p.sfxVol ?? 1;
    this.sync();
  }

  /** An ad is playing: silence everything until it is over. */
  ad(on: boolean): void {
    this.mix.ad = on;
    this.sync();
  }

  /** The portal's own mute. */
  host(muted: boolean): void {
    this.mix.host = muted;
    this.sync();
  }

  /** The loop to play now (null: none); a change hands over (musicPlan.ts). */
  music(id: TrackId | null): void {
    if (id === this.want) return;
    this.want = id;
    this.handOver();
    this.queue.kick();
  }

  /** A named cue (cues.ts): its sound with its rate, level, side and duck. */
  cue(c: Cue): void {
    this.play(c.id, c);
  }

  /** A synthesized effect, or a recorded clip (samples.ts). */
  play(id: SfxId | SampleId, cue: Omit<Cue, 'id'> = {}): void {
    const ctx = this.ctx;
    const clip = isSample(id);
    const buf = clip ? this.clips.get(id) : this.sfx.get(id);
    if (!ctx || !buf || ctx.state !== 'running' || !this.mix.sfxLevel) return;
    const spec = clip ? SAMPLES[id] : SFX_META[id];
    // a synthesized effect has its level rendered in; a clip is played at its own
    const level = (cue.gain ?? 1) * (clip ? SAMPLES[id].gain : 1);
    const rate = (cue.rate ?? 1) * (1 + (Math.random() * 2 - 1) * spec.vary);
    if (!this.throttle.admit(id, spec, ctx.currentTime, buf.duration / rate)) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    let node: AudioNode = src;
    if (level !== 1) {
      const g = ctx.createGain();
      g.gain.value = level;
      node = node.connect(g);
    }
    if (cue.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = cue.pan;
      node = node.connect(p);
    }
    node.connect(this.sfxBus);
    src.start();
    if (cue.duck) this.deck?.dip(buf.duration / rate);
  }

  /** The sounds of one frame of battle. */
  battle(events: readonly BattleEvent[]): void {
    if (!events.length) return;
    for (const c of battleCues(events)) this.cue(c);
  }

  /** For the audition page and checks: what is loaded and running. */
  status(): { state: string; sfx: number; clips: number; tracks: TrackId[]; playing: TrackId | null } {
    const playing = this.deck?.playing ?? null;
    return { state: this.ctx?.state ?? 'none', sfx: this.sfx.size, clips: this.clips.size, tracks: [...this.tracks.keys()], playing };
  }

  /** A user gesture: make the context (it may only start now) or wake it. */
  private unlock(): void {
    if (!this.ctx) this.create();
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'running' && this.mix.running) void ctx.resume().catch(() => {});
  }

  private create(): void {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    let ctx: AudioContext;
    try {
      ctx = new AC();
    } catch {
      return;
    }
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(comp);
    // a little room around the effects
    const room = ctx.createConvolver();
    room.buffer = impulse(ctx, 1.1);
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    this.sfxBus.connect(room).connect(wet).connect(comp);
    this.musicBus = ctx.createGain();
    this.deck = new MusicDeck(ctx, this.musicBus);
    this.deck.duck.connect(comp);
    this.musicBus.gain.value = 0;
    this.sfxBus.gain.value = 0;
    ctx.addEventListener('statechange', () => this.sync());
    this.sync();
    this.queue.kick();
    loadSamples(ctx, (id, buf) => this.clips.set(id, buf));
  }

  /** The short sounds first, then the loop wanted now, then those that may follow it. */
  private nextJob(): RenderJob | null {
    if (!this.ctx) return null;
    const sfx = SFX_IDS.find((id) => !this.sfx.has(id));
    if (sfx) return { kind: 'sfx', id: sfx, sr: SFX_RATE };
    const lead = this.want ?? this.deck?.playing ?? null;
    if (!lead) return null;
    const id = [lead, ...FOLLOWS[lead]].find((t) => !this.tracks.has(t));
    return id ? { kind: 'music', id, sr: MUSIC_RATE } : null;
  }

  private store(done: RenderDone): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const buf = ctx.createBuffer(1, done.data.length, done.sr);
    buf.getChannelData(0).set(done.data);
    if (done.kind === 'sfx') this.sfx.set(done.id, buf);
    else {
      this.tracks.set(done.id, buf);
      for (const id of spare([...this.tracks.keys()], keepNow(this.want, this.deck?.playing ?? null))) this.tracks.delete(id);
      if (done.id === this.want) this.handOver();
    }
  }

  /** Fades the playing loop out and the wanted one in. A loop not rendered yet comes in when
   *  it is ready. */
  private handOver(): void {
    const deck = this.deck;
    if (!deck || deck.playing === this.want) return;
    deck.play(this.want, this.want ? this.tracks.get(this.want) : undefined);
  }

  /** Applies the mix: bus levels, and the context suspended whenever nothing can be heard. */
  private sync(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.mix.musicLevel * MUSIC_LEVEL, t, 0.15);
    this.sfxBus.gain.setTargetAtTime(this.mix.sfxLevel, t, 0.02);
    if (this.mix.running) {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    } else if (ctx.state === 'running') {
      void ctx.suspend().catch(() => {});
    }
  }
}

/** A short stereo room: decaying noise. */
function impulse(ctx: BaseAudioContext, secs: number): AudioBuffer {
  const n = Math.round(secs * ctx.sampleRate);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * (i < 200 ? i / 200 : 1);
  }
  return buf;
}
