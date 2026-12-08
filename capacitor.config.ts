import type { CapacitorConfig } from '@capacitor/cli';

// The native shells: iOS (docs/ios.md) and Android (docs/android.md, below). The iOS shell: the
// web build in Capacitor's WKWebView. `npm run build:ios` writes dist-ios/, `npx cap sync ios`
// copies it into ios/App/App/public and runs pod install (macOS only; CI does both,
// .github/workflows/release-ios.yml). Adapted from D:\standing\client.
//
// Everything native is ours (PSBridgeViewController injects window.PSNative, src/platform/ios/
// bridge.ts) bar two Capacitor plugins: SystemBars, built into the core, and Capgo's updater for
// hot updates (src/platform/ios/ota.ts). This file is compiled into the shell, so a change
// here needs a new binary.

// Our public key for hot updates (PKCS#1 PEM, `-----BEGIN RSA PUBLIC KEY-----`, RSA-2048), pasted
// in whole between the backticks; the private half is only the OTA_PRIVATE_KEY secret of
// ota-ios.yml (docs/ios.md "Hot updates"). With it the updater takes only bundles sealed by that
// key (scripts/otaSign.mjs); empty, it takes any zip whose sha256 the manifest names.
const OTA_PUBLIC_KEY = ``;

// Android (docs/android.md) gets its own web build and its own page origin. The CLI reads this file
// per command, so the platform comes from the command line (`npx cap sync android`); always name
// the platform, since a bare `npx cap sync` would give Android the iOS build. The hostname is
// permanent once the app is out (the save lives in that origin's storage): with Capacitor's
// default https://localhost, the game would take the app for a local preview and send no play
// statistics and keep no save copies (src/game/startup.ts, src/save/saveKeeper.ts).
const ANDROID = process.argv.slice(2).includes('android');
export const ANDROID_HOSTNAME = 'android.gamestao.com';

const config: CapacitorConfig = {
  appId: 'com.gamestao.potionsiege',
  appName: 'Potion Siege',
  webDir: ANDROID ? 'dist-android' : 'dist-ios',
  ...(ANDROID ? { server: { hostname: ANDROID_HOSTNAME, androidScheme: 'https' } } : {}),
  android: {
    // as on iOS: the game's own background before the first frame (chrome://inspect reaches the
    // page in debug builds only, Capacitor's default)
    backgroundColor: '#0e1a2b',
  },
  ios: {
    // 'never': the page keeps the whole screen and env(safe-area-inset-*) reports the real notch
    // and home-indicator bands, which IosPlatform's mount keeps the canvas out of. 'always'
    // insets the web view natively and makes env() read 0.
    contentInset: 'never',
    // the game's own background (COLORS.bg), so there is no white flash before the first frame
    backgroundColor: '#0e1a2b',
    scrollEnabled: false,
  },
  plugins: {
    // Core's SystemBars owns the status bar and the home indicator: at load it shows both unless
    // `hidden`, undoing Info.plist's UIStatusBarHidden, and its extension on CAPBridgeViewController
    // answers prefersHomeIndicatorAutoHidden (not open, so the bridge cannot override it).
    SystemBars: { hidden: true },
    // Hot updates (docs/ios.md "Hot updates"), by hand from ota.ts against our own manifest: the
    // plugin's own loop and Capgo's cloud stay off, and so do its stats, which would report the
    // device and its errors to Capgo. A new shell drops downloaded bundles; a bundle that never
    // booted stays on the device so ota.ts does not fetch it again. A launch has 30 s to call
    // notifyAppReady (after boot) before the plugin rolls back to the bundle before.
    CapacitorUpdater: {
      autoUpdate: false,
      statsUrl: '',
      appReadyTimeout: 30000,
      resetWhenUpdate: true,
      autoDeletePrevious: true,
      autoDeleteFailed: false,
      ...(OTA_PUBLIC_KEY.trim() ? { publicKey: OTA_PUBLIC_KEY.trim() } : {}),
    },
  },
};

export default config;
