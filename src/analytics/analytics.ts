// Gameplay telemetry for tuning retention: who comes back on which day, where first sessions
// stop, how far runs get. Anonymous: a random player id kept in the game's own storage, no
// personal data. Events go to pluggable sinks (console in dev, an HTTP collector when set), once
// the player's privacy answer lets them (privacy.ts): until then they wait in memory, and no id
// is stored.

import { BUCKETS, bucketOf } from '../../server/remoteKeys.mjs';
import type { KeyValueStore } from '../platform/types';
import type { Sharing } from './privacy';
import type { ReplayUpload } from './replayUpload';
import { UNKNOWN_SOURCE } from './source';

export const PLAYER_KEY = 'mb.player';
const DAY_MS = 86_400_000;
/** Events kept in memory while the player has not answered; later ones are dropped. */
const HOLD_MAX = 1000;

export type Props = Record<string, string | number | boolean | string[] | number[] | null>;

export interface TrackedEvent {
  name: string;
  /** Anonymous player id, stable across sessions on this device/account. */
  uid: string;
  /** Session id, new on every page load. */
  sid: string;
  /** Wall-clock ms. */
  ts: number;
  /** Calendar days since this player's first session (0 = install day): D1/D7 come from this. */
  day: number;
  /** 1 for the first session ever. */
  session: number;
  build: string;
  platform: string;
  /** Where the player first came from (source.ts): a `?src=` tag, a referrer host, `direct`,
   *  or `unknown` for a player from before sources were recorded. */
  src: string;
  /** The player's remote config bucket, 0-9 (PlayerRecord.bucket); absent without an id. */
  bucket?: number;
  /** The remote config table in effect and its bucket range, `id` or `id:arm` (src/remote/). */
  cfg?: string;
  props: Props;
}

export interface Sink {
  send(events: TrackedEvent[]): void;
  /** Called when the page is going away; must not wait for anything. */
  flush?(): void;
  /** Gets events at once while the player has not answered the privacy question (a portal's own
   *  telemetry, which runs then anyway); never once they said no. */
  readonly beforeConsent?: boolean;
}

interface PlayerRecord {
  /** '' until the player's events may be sent (privacy.ts): no id is stored before. */
  id: string;
  /** Local calendar day number of the first session. */
  firstDay: number;
  sessions: number;
  /** One-time milestones already reported (first summon, first merge, ...). */
  firsts: string[];
  /** Acquisition source, set on the first visit. */
  src: string;
  /** Remote config bucket, 0-9, fixed on the first launch so the arm a player gets does not change
   *  when the id comes later (consent): bucketOf(id) when there is one then, else a random draw.
   *  Kept on the device; it goes out only on events, so only once the id does. */
  bucket: number;
}

export interface Clock {
  now(): number;
  /** Minutes to add to UTC to get local time (positive east of Greenwich). */
  offsetMinutes(): number;
}

const systemClock: Clock = {
  now: () => Date.now(),
  offsetMinutes: () => -new Date().getTimezoneOffset(),
};

function localDay(clock: Clock): number {
  return Math.floor((clock.now() + clock.offsetMinutes() * 60_000) / DAY_MS);
}

const validBucket = (b: unknown): b is number => Number.isInteger(b) && (b as number) >= 0 && (b as number) < BUCKETS;

function randomId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export class Analytics {
  readonly sessionId = randomId();
  private readonly player: PlayerRecord;
  private readonly startedAt: number;
  /** Events waiting for the player's answer. */
  private held: TrackedEvent[] = [];
  /** Where the battles' replays go, under the same consent (createAnalytics); none in dev and autoplay. */
  replays: ReplayUpload | null = null;

  constructor(
    private readonly store: KeyValueStore,
    private readonly sinks: Sink[],
    private readonly build: string,
    private readonly platform: string,
    private readonly clock: Clock = systemClock,
    /** The source to record when this is the player's first visit (source.ts sourceOf). */
    private readonly newSource: () => string = () => 'direct',
    private sharing: Sharing = 'send',
  ) {
    this.player = this.loadPlayer();
    if (sharing === 'send' && !this.player.id) this.player.id = randomId();
    if (this.player.bucket < 0) this.player.bucket = bucketOf(this.player.id || randomId());
    this.player.sessions++;
    this.savePlayer();
    this.startedAt = clock.now();
  }

  get day(): number {
    return localDay(this.clock) - this.player.firstDay;
  }

  get sessions(): number {
    return this.player.sessions;
  }

  get source(): string {
    return this.player.src;
  }

  /** The install id a request to see or delete data names; null while none is stored. */
  get playerId(): string | null {
    return this.player.id || null;
  }

  /** The player's remote config bucket, 0-9: there from the first launch, consent or not. */
  get bucket(): number {
    return this.player.bucket;
  }

  /** The remote config in effect this launch, put on every event: `id` or `id:arm`, '' for none. */
  cfg = '';

  /** Whether events go out now. */
  get sending(): boolean {
    return this.sharing === 'send';
  }

  /**
   * The player answered (or changed their mind in the settings). `send` stores an id if there is
   * none yet and sends what waited; `off` drops what waited. An id already stored stays, so the
   * settings can still show it for a deletion request.
   */
  setSharing(sharing: Sharing): void {
    this.sharing = sharing;
    if (sharing === 'off') this.held = [];
    if (sharing !== 'send') return;
    if (!this.player.id) {
      this.player.id = randomId();
      this.savePlayer();
    }
    const held = this.held;
    this.held = [];
    for (const ev of held) {
      if (ev.uid) continue;
      ev.uid = this.player.id;
      ev.bucket = this.player.bucket;
    }
    // a sink that took them before the answer already has them
    if (held.length) this.deliver(held, (s) => !s.beforeConsent);
  }

  /** Seconds since this session started. */
  get sessionSeconds(): number {
    return Math.round((this.clock.now() - this.startedAt) / 1000);
  }

  track(name: string, props: Props = {}): void {
    const ev: TrackedEvent = {
      name,
      uid: this.player.id,
      sid: this.sessionId,
      ts: this.clock.now(),
      day: this.day,
      session: this.player.sessions,
      build: this.build,
      platform: this.platform,
      src: this.player.src,
      ...(this.player.id && { bucket: this.player.bucket }),
      ...(this.cfg && { cfg: this.cfg }),
      props,
    };
    if (this.sharing === 'send') this.deliver([ev]);
    else if (this.sharing === 'hold') {
      this.deliver([ev], (s) => !!s.beforeConsent);
      if (this.held.length < HOLD_MAX) this.held.push(ev);
    }
  }

  private deliver(events: TrackedEvent[], to: (s: Sink) => boolean = () => true): void {
    for (const s of this.sinks) {
      if (!to(s)) continue;
      try {
        s.send(events);
      } catch {
        /* telemetry must never break the game */
      }
    }
  }

  /** Tracks `name` only the first time ever for this player (onboarding funnel steps); true
   *  when it did. */
  first(name: string, props: Props = {}): boolean {
    if (this.player.firsts.includes(name)) return false;
    this.player.firsts.push(name);
    this.savePlayer();
    this.track(name, props);
    return true;
  }

  flush(): void {
    for (const s of this.sinks) {
      try {
        s.flush?.();
      } catch {
        /* ignore */
      }
    }
  }

  private loadPlayer(): PlayerRecord {
    try {
      const raw = JSON.parse(this.store.getItem(PLAYER_KEY) ?? 'null') as Partial<PlayerRecord> | null;
      if (raw && typeof raw.id === 'string' && typeof raw.firstDay === 'number') {
        return {
          id: raw.id,
          firstDay: raw.firstDay,
          sessions: Number(raw.sessions) || 0,
          firsts: Array.isArray(raw.firsts) ? raw.firsts.filter((f) => typeof f === 'string') : [],
          src: typeof raw.src === 'string' && raw.src ? raw.src : UNKNOWN_SOURCE,
          // a record from before buckets were kept: the id's bucket, as those launches had
          bucket: validBucket(raw.bucket) ? raw.bucket : raw.id ? bucketOf(raw.id) : -1,
        };
      }
    } catch {
      /* start fresh */
    }
    let src = 'direct';
    try {
      src = this.newSource() || 'direct';
    } catch {
      // no location or referrer to read
    }
    // the id comes with the first send (constructor, setSharing)
    return { id: '', firstDay: localDay(this.clock), sessions: 0, firsts: [], src, bucket: -1 };
  }

  private savePlayer(): void {
    this.store.setItem(PLAYER_KEY, JSON.stringify(this.player));
  }
}
