package com.gamestao.potionsiege;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Map;
import org.json.JSONObject;

// The web key store's copy in the app's preferences (src/platform/ios/mirrorStore.ts): every key
// the game writes to localStorage is also written here and handed back to the page at launch, so
// the save survives "Clear storage" of the web view's data alone. As KeyStore.swift on iOS.
final class KeyStore {
    private final SharedPreferences prefs;

    KeyStore(Context context) {
        prefs = context.getSharedPreferences("ps.kv", Context.MODE_PRIVATE);
    }

    /** Every key as a JSON object of strings. */
    String all() {
        JSONObject out = new JSONObject();
        for (Map.Entry<String, ?> e : prefs.getAll().entrySet()) {
            if (!(e.getValue() instanceof String)) continue;
            try {
                out.put(e.getKey(), e.getValue());
            } catch (Exception ignored) {
                // a key JSON cannot hold is left out
            }
        }
        return out.toString();
    }

    void set(String key, String value) {
        prefs.edit().putString(key, value).apply();
    }
}
