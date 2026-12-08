import type { AdEvent, AdKind, AdState, NotifyState, PSNative } from '../ios/bridge';

// The Android shell's bridge (docs/android.md): MainActivity adds PSBridge.java to the page as
// `window.PSAndroid` with addJavascriptInterface, which passes only strings and numbers, so state
// comes back as JSON text and the shell pushes changes by calling `window.__psAndroid(name, value)`.
// `androidNative` turns that into the iOS shell's `PSNative` (src/platform/ios/bridge.ts), so the
// page's AdMob, reminders and key mirror are the iOS modules, unchanged. Bridge v2: the save
// mirror, links, languages, device, AdMob with UMP and local reminders; no store and no Game
// Center (the save owner is a guest until Play Games). shell.test.ts pins PSBridge.java to this.

/** What PSBridge.java's @JavascriptInterface methods take and give. */
export interface PSAndroid {
  version(): number;
  /** The mirrored key store as a JSON object of strings. */
  saved(): string;
  save(key: string, value: string): void;
  openUrl(url: string): void;
  /** LocaleList.getDefault() as a JSON array of language tags. */
  languages(): string;
  /** 'Samsung SM-A165F Android 15'. */
  device(): string;
  /** AdState as JSON, '' before AdMob has one. */
  adState(): string;
  showAd(kind: string): void;
  adPrivacy(): void;
  /** NotifyState as JSON (not notify(): that is final on every Java object). */
  notifyState(): string;
  notifyAsk(): void;
  notifySchedule(id: string, at: number, title: string, body: string): void;
  notifyCancel(id: string): void;
}

/** The names the shell pushes under, with what each carries. */
interface Pushed {
  adState: AdState;
  adEvent: AdEvent;
  notify: NotifyState;
}

type Scope = { PSAndroid?: unknown; __psAndroid?: unknown };

function parse(text: unknown): unknown {
  if (typeof text !== 'string' || text === '') return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function strings(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, s] of Object.entries(v)) if (typeof s === 'string') out[k] = s;
  }
  return out;
}

/** The Android shell's bridge in the iOS shape, or null outside the Android app. Every call is
 *  guarded: a throw on the Java side (an older shell missing a method) reads as no answer. */
/** A pulled state counts only as an object, as a pushed one does; anything else is no answer. */
const record = (v: unknown): object | null => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export function androidNative(scope: object = globalThis): Partial<PSNative> | null {
  const raw = (scope as Scope).PSAndroid as Partial<PSAndroid> | undefined;
  if (!raw || typeof raw !== 'object' || typeof raw.version !== 'function') return null;
  const call = <T>(f: (() => T) | undefined, fallback: T): T => {
    try {
      return f ? f() : fallback;
    } catch {
      return fallback;
    }
  };
  const listeners: { [K in keyof Pushed]: ((v: Pushed[K]) => void)[] } = { adState: [], adEvent: [], notify: [] };
  (scope as Scope).__psAndroid = (name: unknown, value: unknown) => {
    if (name !== 'adState' && name !== 'adEvent' && name !== 'notify') return;
    if (!record(value)) return;
    for (const cb of listeners[name] as ((v: unknown) => void)[]) cb(value);
  };
  const on =
    <K extends keyof Pushed>(name: K) =>
    (cb: (v: Pushed[K]) => void) => {
      listeners[name].push(cb);
    };
  const langs = parse(call(() => raw.languages?.(), ''));
  return {
    v: call(() => Number(raw.version?.()) || 0, 0),
    saved: strings(parse(call(() => raw.saved?.(), ''))),
    save: (k, v) => call(() => raw.save?.(k, v), undefined),
    openUrl: (url) => call(() => raw.openUrl?.(url), undefined),
    languages: Array.isArray(langs) ? langs.filter((l): l is string => typeof l === 'string') : [],
    device: call(() => String(raw.device?.() ?? ''), ''),
    adState: () => record(parse(call(() => raw.adState?.(), ''))) as AdState | null,
    onAdState: on('adState'),
    onAdEvent: on('adEvent'),
    showAd: (kind: AdKind) => call(() => raw.showAd?.(kind), undefined),
    adPrivacy: () => call(() => raw.adPrivacy?.(), undefined),
    notify: () => record(parse(call(() => raw.notifyState?.(), ''))) as NotifyState | null,
    onNotify: on('notify'),
    notifyAsk: () => call(() => raw.notifyAsk?.(), undefined),
    notifySchedule: (id, at, title, body) => call(() => raw.notifySchedule?.(id, at, title, body), undefined),
    notifyCancel: (id) => call(() => raw.notifyCancel?.(id), undefined),
  };
}
