package com.gamestao.potionsiege;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.LocaleList;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;

// `window.PSAndroid`, the calls the page makes (src/platform/android/androidBridge.ts turns them
// into the iOS shell's PSNative; shell.test.ts pins the two together). JavaScript calls these on a
// background thread with strings and numbers only, so state goes back as JSON text and anything
// that touches the screen hops to the main thread.
final class PSBridge {
    static final String NAME = "PSAndroid";
    /** Raised whenever the contract gains calls (PSNative.v): 2 = save, ads, reminders. */
    static final int VERSION = 2;

    private final Activity activity;
    private final KeyStore keyStore;
    private final AdMob adMob;
    private final Notifications notifications;

    PSBridge(Activity activity, KeyStore keyStore, AdMob adMob, Notifications notifications) {
        this.activity = activity;
        this.keyStore = keyStore;
        this.adMob = adMob;
        this.notifications = notifications;
    }

    @JavascriptInterface
    public int version() {
        return VERSION;
    }

    @JavascriptInterface
    public String saved() {
        return keyStore.all();
    }

    @JavascriptInterface
    public void save(String key, String value) {
        if (key != null && value != null) keyStore.set(key, value);
    }

    /** Only web pages (the privacy policy); never another app's scheme. */
    @JavascriptInterface
    public void openUrl(String url) {
        Uri uri = url == null ? null : Uri.parse(url);
        if (uri == null || !("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) return;
        activity.runOnUiThread(() -> {
            try {
                activity.startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                // no browser on the phone
            }
        });
    }

    @JavascriptInterface
    public String languages() {
        JSONArray out = new JSONArray();
        LocaleList list = LocaleList.getDefault();
        for (int i = 0; i < list.size(); i++) out.put(list.get(i).toLanguageTag());
        return out.toString();
    }

    /** The maker, model and system for problem reports, e.g. "samsung SM-A165F Android 15". */
    @JavascriptInterface
    public String device() {
        return Build.MANUFACTURER + " " + Build.MODEL + " Android " + Build.VERSION.RELEASE;
    }

    @JavascriptInterface
    public String adState() {
        return adMob.stateJson();
    }

    @JavascriptInterface
    public void showAd(String kind) {
        activity.runOnUiThread(() -> adMob.show(kind));
    }

    @JavascriptInterface
    public void adPrivacy() {
        activity.runOnUiThread(adMob::showPrivacyOptions);
    }

    @JavascriptInterface
    public String notifyState() {
        return notifications.stateJson();
    }

    @JavascriptInterface
    public void notifyAsk() {
        activity.runOnUiThread(notifications::ask);
    }

    @JavascriptInterface
    public void notifySchedule(String id, double at, String title, String body) {
        notifications.schedule(id, (long) at, title, body);
    }

    @JavascriptInterface
    public void notifyCancel(String id) {
        notifications.cancel(id);
    }
}
