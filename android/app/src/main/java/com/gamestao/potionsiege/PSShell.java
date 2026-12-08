package com.gamestao.potionsiege;

import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

// The shell's half of the bridge (docs/android.md): holds the key store, AdMob and the reminders,
// adds PSBridge to the page as `window.PSAndroid`, and pushes their changes back as
// `window.__psAndroid(name, value)` (src/platform/android/androidBridge.ts). The Android twin of
// ios/App/App/PSBridgeViewController.swift; it has no methods of Capacitor's own.
@CapacitorPlugin(name = "PSShell")
public class PSShell extends Plugin {

    private AdMob adMob;
    private Notifications notifications;
    private boolean adsStarted = false;

    @Override
    public void load() {
        adMob = new AdMob(getActivity());
        adMob.onChange = (state) -> push("adState", state);
        adMob.onEvent = (event) -> push("adEvent", event);
        notifications = new Notifications(getActivity());
        notifications.onChange = (state) -> push("notify", state);
        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new PSBridge(getActivity(), new KeyStore(getContext()), adMob, notifications), PSBridge.NAME);
    }

    // Google's consent form needs the activity on screen, so ads start at the first resume; the
    // player may also have changed the notification switch in the system settings meanwhile. A launch
    // without network asks Google again at each resume and on AdMob's own timer until the answer comes
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (!adsStarted || adMob.consentFailed()) {
            adsStarted = true;
            adMob.start();
        }
        notifications.refresh(false);
    }

    /** Hands a state or an event to the page; the page may not be listening yet, then it pulls. */
    private void push(String name, JSONObject value) {
        String script = "window.__psAndroid && window.__psAndroid('" + name + "', " + value + ")";
        getBridge().executeOnMainThread(() -> getBridge().getWebView().evaluateJavascript(script, null));
    }
}
