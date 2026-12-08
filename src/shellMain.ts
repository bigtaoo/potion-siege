import { bootFailed } from './bootFail';
import { boot } from './boot';
import type { IosPlatform } from './platform/ios/IosPlatform';
import { BootTrail, errorText } from './platform/ios/bootTrail';
import { applyDownloaded, failedOta, readyOta } from './platform/ios/ota';

// The native shells' start (main.ios.ts, main.android.ts; docs/ios.md, docs/android.md). Each
// launch writes how far it got (bootTrail.ts); one that never finished, and a hot update the
// updater rolled back, go out as anomalies once a later launch is up.
export function runShell(make: () => IosPlatform): void {
  const trail = new BootTrail(localStorage, __PS_BUNDLE__, __PS_BUILD__, () => performance.now());
  const caught = (e: unknown) => trail.error(errorText(e));
  const onError = (e: ErrorEvent) => caught(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => caught(e.reason);
  addEventListener('error', onError);
  addEventListener('unhandledrejection', onRejection);

  /** The launch is through: the game's own anomaly listeners take over from here. */
  const finished = (): void => {
    removeEventListener('error', onError);
    removeEventListener('unhandledrejection', onRejection);
    trail.done();
  };

  /** The platform once made: a start that fails after it reads the language pick from its store. */
  let platform: IosPlatform | undefined;

  const start = async (): Promise<void> => {
    // a hot update the last session downloaded: the page reloads into it, so nothing boots here
    if (await applyDownloaded()) return finished();
    const fake = new URLSearchParams(location.search).get('native');
    if (import.meta.env.DEV && fake) (await import('./platform/ios/fakeNative')).installFakeNative(fake);
    trail.step('platform');
    platform = make();
    trail.step('saves');
    await platform.keepCopies();
    trail.step('boot');
    const game = await boot(platform);
    trail.step('up');
    // StoreKit answers at launch, after a purchase or a restore, and when a refund or a parent's
    // approval comes in; AdMob once a rewarded ad has loaded (the shop's ad offer waits for one)
    platform.storeKit.onChange = () => game.refresh();
    platform.admob.onChange = () => game.refresh();
    for (const version of await failedOta()) {
      trail.push({ kind: 'ota_fail', props: { place: 'boot', bundle: version, msg: `running ${__PS_BUNDLE__}` } });
    }
    for (const p of trail.take()) game.report(p.kind, p.props);
    void readyOta().then(finished);
    // the notification permission, answered on the sheet or changed in the phone's settings
    if (platform.notify) platform.notify.onChange = () => game.refresh();
  };

  start().catch((err) => {
    console.error(err);
    trail.error(errorText(err));
    bootFailed(platform);
  });
}
