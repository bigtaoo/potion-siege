// The collector's friends and duels (server/friends.mjs POST /f, server/duels.mjs POST /d), found
// beside the leaderboard: a host whose board is ours (or backs a portal's) has them, Yandex not
// (the share picture only, owner's call). Each call names this device's save copy; before the
// first battle there is none and the panel says so. Plain-text posts, so the browser sends no
// preflight; every answer comes back as `ok` with its body or as a reason the panel can word.

import { BackedBoard, hidesOurs } from '../board/backedBoard';
import { ServerBoard, type CopySource } from '../board/serverBoard';
import type { Leaderboard } from '../board/types';

/** Why a call failed, as the panel says it (the text keys of lang/en.ts). */
export type Why = 'noCopy' | 'offline' | 'busy' | 'notFound' | 'badCode' | 'self' | 'full' | 'failed' | 'answered' | 'expired' | 'version';

export type Answer<T> = { ok: true; doc: T } | { ok: false; why: Why };

/** [adjective, noun, digits] as word numbers (text.ts nameOf). */
export type Name = readonly number[];

export interface Me {
  code: string;
  name: Name;
  wins: number;
  tag: string;
}

export interface Friend {
  tag: string;
  name: Name;
  endless: number;
  stars: number;
  /** The day of their last saved game, YYYY-MM-DD, or '' if none. */
  day: string;
  fresh?: true;
}

export interface FriendList {
  me: Me | null;
  friends: Friend[];
}

export type SideState = 'open' | 'proving' | 'held' | 'ok' | 'bad' | 'unverified' | 'expired';

export interface Side {
  tag: string;
  name: Name | null;
  state: SideState;
  wave?: number;
  ticks?: number;
}

export interface Duel {
  cid: string;
  mine: boolean;
  week: string;
  seed: number;
  remote: unknown;
  version: number;
  expires: number;
  a: Side;
  to: Side[];
}

export interface Inbox {
  duels: Duel[];
  wins: number;
}

/** A run sent or answered: the save it was played from, its replay and what it reached. */
export interface DuelRunPost {
  save: string;
  replay: unknown;
  wave: number;
  ticks: number;
}

export type Fetch = (url: string, init: { method: 'POST'; body: string }) => Promise<{ status: number; json(): Promise<unknown> }>;

const STATUS: Record<number, Why> = { 400: 'failed', 404: 'notFound', 429: 'busy' };
const CONFLICT: Record<string, Why> = {
  self: 'self',
  full: 'full',
  'their full': 'full',
  'not friends': 'notFound',
  answered: 'answered',
  expired: 'expired',
  'not open': 'expired',
  version: 'version',
};

export class SocialApi {
  constructor(
    readonly url: string,
    private readonly copies: CopySource,
    readonly platform = '',
    private readonly fetcher: Fetch = (u, init) => fetch(u, init),
  ) {}

  /** Whether this device's save has a copy on the server yet (none before the first battle). */
  ready(): boolean {
    return !!this.copies.copyKey();
  }

  /** POST /f: me, list, add {code}, remove {tag}, block {tag}, reset, rename. */
  friends(op: 'me' | 'list' | 'reset' | 'rename'): Promise<Answer<FriendList>>;
  friends(op: 'add', more: { code: string }): Promise<Answer<FriendList>>;
  friends(op: 'remove' | 'block', more: { tag: string }): Promise<Answer<FriendList>>;
  friends(op: string, more: Record<string, string> = {}): Promise<Answer<FriendList>> {
    return this.post<FriendList>('/f', { op, ...more });
  }

  inbox(): Promise<Answer<Inbox>> {
    return this.post<Inbox>('/d', { op: 'inbox' });
  }

  /** Sends a tower run to up to 5 friends (`week`: the week its rule came from). */
  send(to: readonly string[], week: string, run: DuelRunPost): Promise<Answer<{ cid: string }>> {
    return this.post<{ cid: string }>('/d', { op: 'send', to, week, ...run, ...(this.platform ? { platform: this.platform } : {}) });
  }

  answer(cid: string, run: DuelRunPost): Promise<Answer<unknown>> {
    return this.post<unknown>('/d', { op: 'answer', cid, ...run });
  }

  private async post<T>(path: string, body: Record<string, unknown>): Promise<Answer<T>> {
    const copy = this.copies.copyKey();
    if (!copy) return { ok: false, why: 'noCopy' };
    let res;
    try {
      res = await this.fetcher(this.url + path, { method: 'POST', body: JSON.stringify({ ...body, id: copy.id, token: copy.token }) });
    } catch {
      return { ok: false, why: 'offline' };
    }
    const doc = await res.json().catch(() => null);
    if (res.status === 200 || res.status === 202) return { ok: true, doc: doc as T };
    if (res.status === 409) return { ok: false, why: CONFLICT[String((doc as { why?: unknown } | null)?.why)] ?? 'failed' };
    // an unknown copy reads as 404 too: a save not on the server yet
    if (res.status === 404 && path === '/f' && body['op'] !== 'add') return { ok: false, why: 'noCopy' };
    return { ok: false, why: STATUS[res.status] ?? 'failed' };
  }
}

/** The collector's friends and duels beside `board`, or null where there are none. */
export function socialOf(board: Leaderboard | null | undefined, platform: string): SocialApi | null {
  if (platform === 'yandex' || hidesOurs(board)) return null;
  const ours = board instanceof BackedBoard ? board.backup : board;
  if (!(ours instanceof ServerBoard)) return null;
  const base = ours.url.replace(/\/l$/, '');
  return new SocialApi(base, ours.copies, ours.platform);
}
