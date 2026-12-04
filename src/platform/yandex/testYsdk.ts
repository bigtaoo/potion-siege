import type { AdCallbacks, EntriesOpts, PlayerShape, YaGlobal, YsdkShape } from './ysdk';

// A stand-in for Yandex's /sdk.js in the tests: it records what the game sends and lets a test
// fire the platform's events and answer ads by hand.

export interface FakeYsdk {
  global: YaGlobal;
  /** LoadingAPI and GameplayAPI calls: 'ready', 'start', 'stop'. */
  calls: string[];
  /** setData calls: the data and whether it was flushed. */
  saved: [Record<string, unknown>, boolean][];
  scores: [string, number][];
  queries: [string, EntriesOpts][];
  /** The ads asked for, with their callbacks to answer. */
  ads: { kind: 'rewarded' | 'fullscreen'; cb: AdCallbacks }[];
  emit(event: string): void;
}

export interface FakeOpts {
  lang?: string;
  tld?: string;
  stored?: Record<string, unknown>;
  /** null: getPlayer rejects. */
  player?: { id?: string; signedIn?: boolean } | null;
  /** The older boards API only (getLeaderboards). */
  oldBoards?: boolean;
  entries?: unknown[];
  noAds?: boolean;
  /** What ysdk.getStorage() resolves with (none: the method is missing). */
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
}

export function fakeYsdk(opts: FakeOpts = {}): FakeYsdk {
  const listeners = new Map<string, (() => void)[]>();
  const fake: FakeYsdk = {
    global: {},
    calls: [],
    saved: [],
    scores: [],
    queries: [],
    ads: [],
    emit: (event) => listeners.get(event)?.forEach((cb) => cb()),
  };
  const p = opts.player === undefined ? {} : opts.player;
  const player: PlayerShape | null = p && {
    getData: async () => ({ ...opts.stored }),
    setData: async (data, flush) => void fake.saved.push([data, flush === true]),
    isAuthorized: () => p.signedIn === true,
    getUniqueID: () => p.id ?? 'u-guest',
    getMode: () => (p.signedIn ? '' : 'lite'),
  };
  const setScore = async (name: string, score: number) => void fake.scores.push([name, score]);
  const getEntries = async (name: string, o: EntriesOpts) => (fake.queries.push([name, o]), { entries: opts.entries ?? [] });
  const sdk: YsdkShape = {
    environment: { i18n: { lang: opts.lang ?? 'ru', tld: opts.tld ?? 'ru' }, app: { id: '123' } },
    deviceInfo: { type: 'desktop' },
    features: {
      LoadingAPI: { ready: () => void fake.calls.push('ready') },
      GameplayAPI: { start: () => void fake.calls.push('start'), stop: () => void fake.calls.push('stop') },
    },
    adv: opts.noAds
      ? {}
      : {
          showFullscreenAdv: ({ callbacks }) => void fake.ads.push({ kind: 'fullscreen', cb: callbacks }),
          showRewardedVideo: ({ callbacks }) => void fake.ads.push({ kind: 'rewarded', cb: callbacks }),
        },
    ...(opts.storage ? { getStorage: async () => opts.storage } : {}),
    getPlayer: async () => {
      if (!player) throw new Error('no player');
      return player;
    },
    ...(opts.oldBoards
      ? { getLeaderboards: async () => ({ setLeaderboardScore: setScore, getLeaderboardEntries: getEntries }) }
      : { leaderboards: { setScore, getEntries } }),
    on: (event, cb) => void listeners.set(event, [...(listeners.get(event) ?? []), cb as () => void]),
  };
  fake.global.YaGames = { init: async () => sdk };
  return fake;
}
