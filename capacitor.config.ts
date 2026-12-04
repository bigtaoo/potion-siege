import type { CapacitorConfig } from '@capacitor/cli';

// The iOS shell (docs/ios.md): the web build in Capacitor's WKWebView. `npm run build:ios` writes
// dist-ios/, `npx cap sync ios` copies it into ios/App/App/public and runs pod install (macOS
// only; CI does both, .github/workflows/release-ios.yml). Adapted from D:\standing\client.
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

const config: CapacitorConfig = {
  appId: 'com.gamestao.potionsiege',
  appName: 'Potion Siege',
  webDir: 'dist-ios',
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
