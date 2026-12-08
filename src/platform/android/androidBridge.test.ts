import { describe, expect, it, vi } from 'vitest';
import { androidNative, type PSAndroid } from './androidBridge';
import type { AdEvent, AdState, NotifyState } from '../ios/bridge';

// The Android shell's `window.PSAndroid` (strings and numbers only) turned into the iOS shell's
// PSNative, over a stub of PSBridge.java.

const ADS: AdState = { status: 'on', rewarded: true, interstitial: false, privacyOptions: true, error: null };

function stub(over: Partial<PSAndroid> = {}) {
  const calls: unknown[][] = [];
  const raw: PSAndroid = {
    version: () => 2,
    saved: () => '{"ps.save":"{\\"crystals\\":7}","n":3}',
    save: (k, v) => calls.push(['save', k, v]),
    openUrl: (url) => calls.push(['openUrl', url]),
    languages: () => '["de-DE","en-US"]',
    device: () => 'samsung SM-A165F Android 15',
    adState: () => JSON.stringify(ADS),
    showAd: (kind) => calls.push(['showAd', kind]),
    adPrivacy: () => calls.push(['adPrivacy']),
    notifyState: () => '{"status":"unknown"}',
    notifyAsk: () => calls.push(['notifyAsk']),
    notifySchedule: (id, at, title, body) => calls.push(['notifySchedule', id, at, title, body]),
    notifyCancel: (id) => calls.push(['notifyCancel', id]),
    ...over,
  };
  const scope: { PSAndroid?: unknown; __psAndroid?: (name: unknown, value: unknown) => void } = { PSAndroid: raw };
  return { scope, calls, native: androidNative(scope) };
}

describe('androidNative', () => {
  it('is null outside the Android app', () => {
    expect(androidNative({})).toBeNull();
    expect(androidNative({ PSAndroid: {} })).toBeNull();
    expect(androidNative({ PSAndroid: 'x' })).toBeNull();
  });

  it('reads the version, the kept save, the languages and the device', () => {
    const { native } = stub();
    expect(native?.v).toBe(2);
    // only strings are kept from the key store
    expect(native?.saved).toEqual({ 'ps.save': '{"crystals":7}' });
    expect(native?.languages).toEqual(['de-DE', 'en-US']);
    expect(native?.device).toBe('samsung SM-A165F Android 15');
    expect(native?.adState?.()).toEqual(ADS);
    expect(native?.notify?.()).toEqual({ status: 'unknown' });
  });

  it('passes the calls through as strings and numbers', () => {
    const { native, calls } = stub();
    native?.save?.('ps.save', '{}');
    native?.openUrl?.('https://p.gamestao.com/privacy');
    native?.showAd?.('rewarded');
    native?.adPrivacy?.();
    native?.notifyAsk?.();
    native?.notifySchedule?.('daily', 1_800_000_000_000, 'Title', 'Body');
    native?.notifyCancel?.('daily');
    expect(calls).toEqual([
      ['save', 'ps.save', '{}'],
      ['openUrl', 'https://p.gamestao.com/privacy'],
      ['showAd', 'rewarded'],
      ['adPrivacy'],
      ['notifyAsk'],
      ['notifySchedule', 'daily', 1_800_000_000_000, 'Title', 'Body'],
      ['notifyCancel', 'daily'],
    ]);
  });

  it('hands what the shell pushes to the listeners of that name', () => {
    const { native, scope } = stub();
    const ads = vi.fn<(s: AdState) => void>();
    const events = vi.fn<(e: AdEvent) => void>();
    const notify = vi.fn<(s: NotifyState) => void>();
    native?.onAdState?.(ads);
    native?.onAdEvent?.(events);
    native?.onNotify?.(notify);
    scope.__psAndroid?.('adState', ADS);
    scope.__psAndroid?.('adEvent', { kind: 'rewarded', event: 'done', ok: true });
    scope.__psAndroid?.('notify', { status: 'on' });
    // unknown names and non-objects are dropped
    scope.__psAndroid?.('store', { owned: [] });
    scope.__psAndroid?.('adState', 'on');
    expect(ads.mock.calls).toEqual([[ADS]]);
    expect(events.mock.calls).toEqual([[{ kind: 'rewarded', event: 'done', ok: true }]]);
    expect(notify.mock.calls).toEqual([[{ status: 'on' }]]);
  });

  it('reads no answer from a throw, an empty state or broken JSON', () => {
    const boom = () => {
      throw new Error('older shell');
    };
    const { native } = stub({ saved: () => 'not json', languages: boom, device: boom, adState: () => '', notifyState: boom, showAd: boom });
    expect(native?.saved).toEqual({});
    expect(native?.languages).toEqual([]);
    expect(native?.device).toBe('');
    expect(native?.adState?.()).toBeNull();
    expect(native?.notify?.()).toBeNull();
    expect(() => native?.showAd?.('interstitial')).not.toThrow();
    // a pulled state that parses but is no object is no answer either
    const odd = stub({ adState: () => '1', notifyState: () => '[]' }).native;
    expect(odd?.adState?.()).toBeNull();
    expect(odd?.notify?.()).toBeNull();
    // an array is no key store, and a version that is no number reads as 0
    expect(stub({ saved: () => '["a"]', version: () => Number.NaN }).native).toMatchObject({ saved: {}, v: 0 });
  });
});
