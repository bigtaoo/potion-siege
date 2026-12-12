import type { BridgeGlobal, BridgeShape } from './bridge';

// A stand-in for Playgama's Bridge script in the tests: it records what the game sends and lets a
// test fire the platform's events and answer ads by hand.

export interface FakeBridge {
  global: BridgeGlobal;
  messages: string[];
  tracked: [string, unknown][];
  saved: [string[], string[]][];
  emit(event: string, value: unknown): void;
  /** The ad calls made: 'rewarded' or 'interstitial'. */
  shown: string[];
  scores: [string, number][];
}

/** What the fake portal reports: `links` its isExternalLinksAllowed, `device` its device.type. */
export interface FakeOpts {
  id?: string;
  stored?: Record<string, unknown>;
  adblock?: boolean;
  audio?: boolean;
  rewarded?: boolean;
  interstitial?: boolean;
  language?: string;
  boards?: string;
  player?: { id?: string | null; isAuthorized?: boolean };
  links?: boolean;
  device?: string;
}

export function fakeBridge(opts: FakeOpts = {}): FakeBridge {
  const listeners = new Map<string, ((v: unknown) => void)[]>();
  const on = (event: string, cb: (v: unknown) => void) => void listeners.set(event, [...(listeners.get(event) ?? []), cb]);
  const fake: FakeBridge = {
    global: {},
    messages: [],
    tracked: [],
    saved: [],
    shown: [],
    scores: [],
    emit: (event, value) => listeners.get(event)?.forEach((cb) => cb(value)),
  };
  const bridge: BridgeShape = {
    initialize: async () => {},
    version: '2.9.0',
    platform: {
      id: opts.id ?? 'playgama',
      language: opts.language,
      isAudioEnabled: opts.audio ?? true,
      isExternalLinksAllowed: opts.links,
      on,
      sendMessage: (m) => void fake.messages.push(m),
    },
    storage: {
      get: async (keys) => keys.map((k) => opts.stored?.[k] ?? null),
      set: async (keys, values) => void fake.saved.push([keys, values]),
    },
    advertisement: {
      isRewardedSupported: opts.rewarded ?? true,
      isInterstitialSupported: opts.interstitial ?? true,
      checkAdBlock: async () => opts.adblock === true,
      showRewarded: () => void fake.shown.push('rewarded'),
      showInterstitial: () => void fake.shown.push('interstitial'),
      on,
    },
    device: { type: opts.device ?? 'desktop' },
    player: opts.player ?? { id: null, isAuthorized: false },
    analytics: { send: (e, d) => void fake.tracked.push([e, d]) },
    leaderboards: { type: opts.boards ?? 'in_game', setScore: async (id, score) => void fake.scores.push([id, score]) },
  };
  fake.global.bridge = bridge;
  return fake;
}
