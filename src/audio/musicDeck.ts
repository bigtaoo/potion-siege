// The music's own nodes: the loop playing now (a source and its fader), the hand-over from one
// loop to the next, and the duck that pulls the music down under a reaction or a spell. Every
// ramp starts from the value the param holds at that moment, so nothing jumps (no clicks).

import type { TrackId } from './tracks';
import { handover } from './musicPlan';

type Voice = { id: TrackId; src: AudioBufferSourceNode; gain: GainNode };

/** How far the duck pulls the music down, and how fast it goes down and comes back. */
export const DUCK = { depth: 0.45, down: 0.06, up: 0.45, holdMax: 1.6 };

/** Holds a param where it is at `t` and drops what was scheduled after (without the newer
 *  cancelAndHoldAtTime, by setting the value it reads now). */
export function holdAt(p: AudioParam, t: number): void {
  const hold = (p as { cancelAndHoldAtTime?: (t: number) => AudioParam }).cancelAndHoldAtTime;
  if (hold) {
    hold.call(p, t);
    return;
  }
  const v = p.value;
  p.cancelScheduledValues(t);
  p.setValueAtTime(v, t);
}

export class MusicDeck {
  private voice: Voice | null = null;
  /** The last loop that played, to choose how the next one comes in. */
  private was: TrackId | null = null;
  readonly duck: GainNode;

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly bus: GainNode,
  ) {
    this.duck = ctx.createGain();
    bus.connect(this.duck);
  }

  get playing(): TrackId | null {
    return this.voice?.id ?? null;
  }

  /** Hands over to `id` (null: silence). `buf` is its loop, or undefined while it is still being
   *  rendered or loaded: then the old loop fades and the new one comes in by a later call once it
   *  is in. `loop` is where the loop sits inside a file's buffer (audioFiles.ts); without it the
   *  whole buffer loops. */
  play(id: TrackId | null, buf: AudioBuffer | undefined, loop?: readonly [number, number]): void {
    if (this.voice?.id === id && id) return;
    const t = this.ctx.currentTime;
    const old = this.voice;
    const plan = handover(old?.id ?? null, id);
    if (old) {
      holdAt(old.gain.gain, t);
      old.gain.gain.linearRampToValueAtTime(0, t + plan.out);
      old.src.stop(t + plan.out + 0.05);
      this.voice = null;
      this.was = old.id;
    }
    if (!id || !buf) return;
    // a loop coming in after one that already faded (it was not rendered in time) is the
    // first again only when nothing played before
    const p = old ? plan : handover(this.was && this.was !== id ? this.was : null, id);
    const start = t + (old ? p.wait : 0);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    if (loop) {
      src.loopStart = loop[0];
      src.loopEnd = loop[1];
    }
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + p.in);
    src.connect(gain).connect(this.bus);
    src.start(start, loop ? loop[0] : 0);
    this.voice = { id, src, gain };
  }

  /** A sound the music should make way for: down quickly, held for `len` seconds, back slowly. */
  dip(len: number): void {
    const t = this.ctx.currentTime;
    const g = this.duck.gain;
    holdAt(g, t);
    g.linearRampToValueAtTime(DUCK.depth, t + DUCK.down);
    const back = t + DUCK.down + Math.min(DUCK.holdMax, Math.max(0, len));
    g.setValueAtTime(DUCK.depth, back);
    g.linearRampToValueAtTime(1, back + DUCK.up);
  }
}
