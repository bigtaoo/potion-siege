package com.gamestao.potionsiege;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.function.Consumer;
import org.json.JSONObject;

// AdMob for the bridge (docs/android.md "Ads"), the twin of ios/App/App/AdMob.swift: Google's
// consent form (UMP) once the game is on screen, then a rewarded ad and an interstitial kept
// loaded. Every request is non-personalised (npa=1). The page sees the state and asks for one ad at
// a time; how it went comes back as events. Everything here runs on the main thread.
final class AdMob {

    /** Our units once the owner has made the Android app in AdMob (docs/android.md); until then
     *  Google's demo units, which serve test ads only. Never tap a live ad yourself. */
    private static final boolean LIVE = false;
    private static final String LIVE_REWARDED = "";
    private static final String LIVE_INTERSTITIAL = "";
    private static final String TEST_REWARDED = "ca-app-pub-3940256099942544/5224354917";
    private static final String TEST_INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";

    private static String unit(String kind) {
        boolean rewarded = "rewarded".equals(kind);
        if (LIVE) return rewarded ? LIVE_REWARDED : LIVE_INTERSTITIAL;
        return rewarded ? TEST_REWARDED : TEST_INTERSTITIAL;
    }

    /** Called with every new state. */
    Consumer<JSONObject> onChange = (s) -> {};
    /** An ad the page asked for: "started" once it is on screen, then "done" (ok: the reward was
     *  earned), or "done" alone when it could not be shown. */
    Consumer<JSONObject> onEvent = (e) -> {};

    private final Activity activity;
    private final ConsentInformation consent;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean started = false;
    private boolean initialized = false;
    private RewardedAd rewardedAd;
    private InterstitialAd interstitialAd;
    private final boolean[] loading = new boolean[2];
    private final int[] failures = new int[2];
    private String showing;
    private boolean earned = false;
    private String error;
    private int consentFailures = 0;
    private final Runnable consentRetry = this::askAgain;
    private volatile String stateJson = "";

    AdMob(Activity activity) {
        this.activity = activity;
        this.consent = UserMessagingPlatform.getConsentInformation(activity);
    }

    /** The last state as JSON, '' before the first; read from the page's thread. */
    String stateJson() {
        return stateJson;
    }

    /** Asks for consent where it applies, then starts the SDK. Called once the activity is on screen. */
    void start() {
        consent.requestConsentInfoUpdate(
            activity,
            new ConsentRequestParameters.Builder().build(),
            () -> {
                error = null;
                consentFailures = 0;
                main.removeCallbacks(consentRetry);
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, (formError) -> consentSettled());
            },
            (requestError) -> {
                // no answer from Google's consent service: the page shows why ads stay off
                error = "consent " + requestError.getErrorCode() + ": " + requestError.getMessage();
                consentSettled();
                retryConsent();
            }
        );
        // an answer from an earlier launch allows ads now, before the update comes back
        if (consent.canRequestAds()) startAds();
        refresh();
    }

    /** The network may come back while the game stays on screen: ask again, backing off to five minutes. */
    private void retryConsent() {
        consentFailures++;
        long delay = (long) Math.min(300_000.0, 15_000.0 * Math.pow(2, consentFailures - 1));
        // one retry pending at a time, also when a resume asked again in between
        main.removeCallbacks(consentRetry);
        main.postDelayed(consentRetry, delay);
    }

    private void askAgain() {
        if (consentFailed() && !activity.isFinishing()) start();
    }

    /** The last consent request found no network, so nothing has started: the next resume asks again. */
    boolean consentFailed() {
        return !started && error != null && error.startsWith("consent ");
    }

    /** Google's privacy options form, from the settings button. */
    void showPrivacyOptions() {
        UserMessagingPlatform.showPrivacyOptionsForm(activity, (formError) -> consentSettled());
    }

    void show(String kind) {
        if (showing != null || activity.isFinishing()) {
            event(kind, "done", false);
            return;
        }
        if ("rewarded".equals(kind) && rewardedAd != null) {
            RewardedAd ad = rewardedAd;
            rewardedAd = null;
            begin(kind);
            ad.setFullScreenContentCallback(callback());
            ad.show(activity, (reward) -> earned = true);
        } else if ("interstitial".equals(kind) && interstitialAd != null) {
            InterstitialAd ad = interstitialAd;
            interstitialAd = null;
            begin(kind);
            ad.setFullScreenContentCallback(callback());
            ad.show(activity);
        } else {
            event(kind, "done", false);
            load(kind);
        }
        refresh();
    }

    private void begin(String kind) {
        showing = kind;
        earned = false;
    }

    private FullScreenContentCallback callback() {
        return new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                if (showing != null) event(showing, "started", false);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                // the reward is paid once the ad is gone, never while it is still on screen
                finish(earned);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                record(adError);
                finish(false);
            }
        };
    }

    private void consentSettled() {
        if (consent.canRequestAds()) {
            startAds();
            // consent given again after a withdrawal: the SDK is up, so load what was dropped
            load("rewarded");
            load("interstitial");
        } else {
            // consent withdrawn from the privacy options: nothing loaded is shown any more
            rewardedAd = null;
            interstitialAd = null;
        }
        refresh();
    }

    private void startAds() {
        if (started) return;
        started = true;
        // Google asks for initialize off the main thread; loads wait for it
        new Thread(() -> MobileAds.initialize(activity, (status) -> main.post(() -> {
            initialized = true;
            load("rewarded");
            load("interstitial");
        }))).start();
    }

    private void load(String kind) {
        int i = "rewarded".equals(kind) ? 0 : 1;
        if (!initialized || !consent.canRequestAds() || loading[i]) return;
        loading[i] = true;
        if (i == 0) {
            RewardedAd.load(activity, unit(kind), request(), new RewardedAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull RewardedAd ad) {
                    // consent withdrawn while this was loading: drop it
                    if (consent.canRequestAds()) rewardedAd = ad;
                    loaded(kind, null);
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) {
                    loaded(kind, e);
                }
            });
        } else {
            InterstitialAd.load(activity, unit(kind), request(), new InterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull InterstitialAd ad) {
                    if (consent.canRequestAds()) interstitialAd = ad;
                    loaded(kind, null);
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) {
                    loaded(kind, e);
                }
            });
        }
    }

    private void loaded(String kind, AdError e) {
        int i = "rewarded".equals(kind) ? 0 : 1;
        loading[i] = false;
        if (e != null) {
            record(e);
            // no fill is normal before the app is live: try again, backing off to five minutes
            failures[i]++;
            long delay = (long) Math.min(300_000.0, 15_000.0 * Math.pow(2, failures[i] - 1));
            main.postDelayed(() -> load(kind), delay);
        } else {
            failures[i] = 0;
            error = null;
        }
        refresh();
    }

    private void finish(boolean ok) {
        String kind = showing;
        if (kind == null) return;
        showing = null;
        earned = false;
        event(kind, "done", ok);
        load(kind);
        refresh();
    }

    /** The domain and code tell no fill (3) from a wrong unit or a network failure. */
    private void record(AdError e) {
        error = e.getDomain() + " " + e.getCode() + ": " + e.getMessage();
    }

    private void event(String kind, String what, boolean ok) {
        try {
            onEvent.accept(new JSONObject().put("kind", kind).put("event", what).put("ok", ok));
        } catch (Exception ignored) {
            // JSONObject.put only throws on NaN
        }
    }

    private void refresh() {
        try {
            String status = consent.canRequestAds() ? "on"
                : consent.getConsentStatus() == ConsentInformation.ConsentStatus.UNKNOWN ? "pending" : "off";
            JSONObject next = new JSONObject()
                .put("status", status)
                .put("rewarded", rewardedAd != null)
                .put("interstitial", interstitialAd != null)
                .put("privacyOptions", consent.getPrivacyOptionsRequirementStatus()
                    == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED)
                .put("error", error == null ? JSONObject.NULL : error);
            String text = next.toString();
            if (text.equals(stateJson)) return;
            stateJson = text;
            onChange.accept(next);
        } catch (Exception ignored) {
            // JSONObject.put only throws on NaN
        }
    }

    /** Non-personalised (npa=1), as on iOS: the store listing says no ad tracking. */
    private static AdRequest request() {
        Bundle extras = new Bundle();
        extras.putString("npa", "1");
        return new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, extras).build();
    }
}
