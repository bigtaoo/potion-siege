import { urlSwitches } from '../../core/switches';
import { updatesSwitch } from '../fakeUpdates';
import { psNative, type PSNative } from '../ios/bridge';
import { IosPlatform } from '../ios/IosPlatform';
import { otaUpdates } from '../ios/ota';
import type { AppUpdates } from '../types';
import { androidNative } from './androidBridge';

// The Android app (docs/android.md): the iOS app's host (src/platform/ios/IosPlatform.ts) over the
// Android shell's bridge, which androidBridge.ts puts in the iOS shape. So the save is mirrored
// into SharedPreferences, ads are AdMob's with Google's UMP consent, reminders are local
// notifications, hot updates are Capgo's against our own manifest, and the buzz is Capacitor's
// Haptics plugin, all as on iOS. What the Android shell lacks reads as absent there: no store (the
// ad-free card waits for Play Billing), no Game Center (the save copies are a guest's until Play
// Games). Telemetry and the save copies go out as host `android`.

/** The Android shell's own hot-update manifest, beside iOS's on our OTA host (BUNDLE_ORIGIN). */
export const ANDROID_MANIFEST_URL = 'https://ps-ota.gamestao.com/android/manifest.json';

export class AndroidPlatform extends IosPlatform {
  override readonly name: string = 'android';
  /** Hot updates from Android's manifest; ?ota=fake stands in during development. */
  override readonly updates: AppUpdates = updatesSwitch(urlSwitches(location.search)) ?? otaUpdates(ANDROID_MANIFEST_URL);

  /** The shell's bridge; in a development browser, `?native=1`'s fake iOS bridge (fakeNative.ts). */
  constructor(native: Partial<PSNative> | null = androidNative() ?? psNative(), doc: Document = document) {
    super(native, doc);
  }
}
