import { describe, expect, it } from 'vitest';
import capConfig from '../../../capacitor.config.ts?raw';
import podfile from '../../../ios/App/Podfile?raw';
import manifest from '../../../android/app/src/main/AndroidManifest.xml?raw';
import appGradle from '../../../android/app/build.gradle?raw';
import variables from '../../../android/variables.gradle?raw';
import gitignore from '../../../android/.gitignore?raw';
import styles from '../../../android/app/src/main/res/values/styles.xml?raw';
import mainActivity from '../../../android/app/src/main/java/com/gamestao/potionsiege/MainActivity.java?raw';
import shell from '../../../android/app/src/main/java/com/gamestao/potionsiege/PSShell.java?raw';
import bridgeJava from '../../../android/app/src/main/java/com/gamestao/potionsiege/PSBridge.java?raw';
import adMob from '../../../android/app/src/main/java/com/gamestao/potionsiege/AdMob.java?raw';
import notifications from '../../../android/app/src/main/java/com/gamestao/potionsiege/Notifications.java?raw';
import receiver from '../../../android/app/src/main/java/com/gamestao/potionsiege/ReminderReceiver.java?raw';
import bridgeTs from './androidBridge.ts?raw';
import { ANDROID_HOSTNAME } from '../../../capacitor.config';

// Vitest compiles no Java, so these pin the Android project to the web side as text: the names
// both sides must agree on, and the settings a device test would otherwise be the first to catch
// (docs/android.md). `npm run android:debug` is what compiles it.

const APP_ID = 'com.gamestao.potionsiege';
/** Google's sample app id for Android, which serves only test ads. */
const SAMPLE_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

/** The method names of a block of TypeScript interface or Java class text. */
function tsMethods(text: string): string[] {
  const body = text.split('export interface PSAndroid {')[1].split('\n}')[0];
  return [...body.matchAll(/^ {2}(\w+)\(/gm)].map((m) => m[1]).sort();
}

describe('Android shell', () => {
  it('names one application id everywhere', () => {
    expect(capConfig).toContain(`appId: '${APP_ID}'`);
    expect(appGradle).toContain(`applicationId "${APP_ID}"`);
    expect(appGradle).toContain(`namespace = "${APP_ID}"`);
    expect(mainActivity).toContain(`package ${APP_ID};`);
  });

  it('serves the page from its own https origin, never localhost', () => {
    // with localhost the game would take the app for a local preview (no statistics, no copies)
    expect(ANDROID_HOSTNAME).not.toMatch(/localhost|127\.0\.0\.1/);
    expect(capConfig).toContain("server: { hostname: ANDROID_HOSTNAME, androidScheme: 'https' }");
    expect(capConfig).toContain("webDir: ANDROID ? 'dist-android' : 'dist-ios'");
  });

  it('adds the bridge before the first load, under the name the page reads', () => {
    expect(mainActivity.indexOf('registerPlugin(PSShell.class)')).toBeLessThan(mainActivity.indexOf('super.onCreate'));
    expect(shell.split('public void load()')[1]).toContain('addJavascriptInterface(');
    expect(bridgeJava).toContain('static final String NAME = "PSAndroid";');
    expect(bridgeTs).toContain('(scope as Scope).PSAndroid');
  });

  it('answers every call androidBridge.ts makes, and nothing else', () => {
    const java = [...bridgeJava.matchAll(/@JavascriptInterface\s+public \w+ (\w+)\(/g)].map((m) => m[1]).sort();
    expect(java).toEqual(tsMethods(bridgeTs));
    // notify.ts and IosPlatform read v2: reminders, but no store and no Game Center
    expect(bridgeJava).toContain('static final int VERSION = 2;');
  });

  it('pushes the names the page listens to, through the hook it installs', () => {
    expect(shell).toContain("window.__psAndroid && window.__psAndroid('\" + name + \"', \" + value + \")");
    for (const name of ['adState', 'adEvent', 'notify']) {
      expect(shell).toContain(`push("${name}"`);
      expect(bridgeTs).toContain(`name !== '${name}'`);
    }
    // admob.ts reads these keys
    for (const key of ['"status"', '"rewarded"', '"interstitial"', '"privacyOptions"', '"error"']) expect(adMob).toContain(`.put(${key}`);
    for (const key of ['"kind"', '"event"', '"ok"']) expect(adMob).toContain(`.put(${key}`);
    for (const event of ['"started"', '"done"']) expect(adMob).toContain(event);
    // notify.ts reads these three states
    for (const s of ['"unknown"', '"on"', '"off"']) expect(notifications).toContain(s);
  });

  it("serves AdMob non-personalised, after Google's consent, with test units until live", () => {
    expect(variables).toMatch(/playServicesAdsVersion = '\d+\.\d+\.\d+'/);
    expect(appGradle).toContain('com.google.android.gms:play-services-ads:$playServicesAdsVersion');
    expect(adMob).toContain('extras.putString("npa", "1")');
    expect(adMob.split('private void load(')[1].split('loading[i] = true')[0]).toContain('consent.canRequestAds()');
    expect(shell.split('protected void handleOnResume()')[1]).toContain('adMob.start()');
    // the app id and the units are Google's demo ones until the owner makes the app in AdMob
    expect(manifest).toContain('android:name="com.google.android.gms.ads.APPLICATION_ID"');
    expect(manifest).toContain(`android:value="${SAMPLE_APP_ID}"`);
    expect(adMob).toContain('private static final boolean LIVE = false;');
  });

  it('books reminders that survive a restart, after asking from a tap', () => {
    for (const p of ['INTERNET', 'POST_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED']) expect(manifest).toContain(`android.permission.${p}"`);
    expect(manifest).not.toContain('SCHEDULE_EXACT_ALARM');
    expect(manifest).toContain('<receiver android:name=".ReminderReceiver" android:exported="false">');
    expect(manifest).toContain('android.intent.action.BOOT_COMPLETED');
    expect(receiver).toContain('Notifications.rearm(context)');
    expect(notifications).toContain('setAndAllowWhileIdle(');
    // the permission sheet only from ask(), never at launch
    expect(notifications.match(/permission\.launch\(/g)?.length).toBe(1);
    expect(notifications.split('void ask()')[1].split('void schedule(')[0]).toContain('permission.launch(');
  });

  it('is a phone game in portrait on the game\'s own dark background', () => {
    expect(manifest).toContain('android:screenOrientation="portrait"');
    expect(styles).toContain('<item name="windowSplashScreenBackground">#0e1a2b</item>');
    expect(capConfig).toContain("backgroundColor: '#0e1a2b'");
  });

  it('commits no signing secrets', () => {
    expect(appGradle).not.toMatch(/storePassword|keyPassword|signingConfigs/);
    for (const line of ['*.jks', '*.keystore', 'keystore.properties', 'local.properties']) expect(gitignore.split(/\r?\n/)).toContain(line);
  });

  it('buzzes through Capacitor Haptics in both shells', () => {
    expect(podfile).toContain("pod 'CapacitorHaptics', :path => '../../node_modules/@capacitor/haptics'");
  });
});
