import { beforeAll, describe, expect, it } from 'vitest';
import type { AdState, PSNative } from '../ios/bridge';
import { AndroidPlatform, ANDROID_MANIFEST_URL } from './AndroidPlatform';

// The Android host: the iOS host over the Android bridge (bridge v2: ads and reminders, no store
// and no Game Center), with its own name and its own hot-update manifest.

beforeAll(() => {
  (globalThis as { location?: unknown }).location ??= { search: '' };
});

const ADS_ON: AdState = { status: 'on', rewarded: true, interstitial: true, privacyOptions: false, error: null };

function fakeDoc(): Document {
  return {
    createElement: () => ({ id: '', style: { cssText: '' } }),
    body: { appendChild: () => {} },
  } as unknown as Document;
}

function shell(): { native: Partial<PSNative>; shown: string[] } {
  const shown: string[] = [];
  const native: Partial<PSNative> = {
    v: 2,
    saved: { 'ps.save': '{"crystals":7}' },
    save: () => {},
    languages: ['fr-FR'],
    adState: () => ADS_ON,
    onAdState: () => {},
    onAdEvent: () => {},
    showAd: (kind) => shown.push(kind),
    notify: () => ({ status: 'unknown' }),
    onNotify: () => {},
    notifyAsk: () => {},
    notifySchedule: () => {},
    notifyCancel: () => {},
  };
  return { native, shown };
}

describe('AndroidPlatform', () => {
  it('names itself android, so play statistics and boards tell it from iOS', () => {
    const p = new AndroidPlatform(shell().native, fakeDoc());
    expect(p.name).toBe('android');
    expect(p.storage.getItem('ps.save')).toBe('{"crystals":7}');
    expect(p.languages()).toEqual(['fr-FR']);
  });

  it('plays AdMob and offers reminders, but sells nothing', () => {
    const s = shell();
    const p = new AndroidPlatform(s.native, fakeDoc());
    expect(p.store).toBeNull();
    expect(p.rewardedAvailable()).toBe(true);
    void p.rewarded(() => {});
    expect(s.shown).toEqual(['rewarded']);
    expect(p.notify?.status()).toBe('unknown');
  });

  it('keeps the save as a guest: no Game Center on Android', async () => {
    const p = new AndroidPlatform(shell().native, fakeDoc());
    expect(await p.gameCenter.player()).toBeNull();
  });

  it('reads hot updates from its own manifest', () => {
    expect(ANDROID_MANIFEST_URL).toBe('https://ps-ota.gamestao.com/android/manifest.json');
    expect(new AndroidPlatform(null, fakeDoc()).updates).toBeTruthy();
  });
});
