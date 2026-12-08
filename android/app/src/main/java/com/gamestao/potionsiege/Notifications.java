package com.gamestao.potionsiege;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import java.util.Iterator;
import java.util.function.Consumer;
import org.json.JSONObject;

// Local reminders for the bridge (docs/android.md "Reminders"), the twin of
// ios/App/App/Notifications.swift: today's challenge is open, a welcome gift waits. Nothing is
// asked at launch; the game asks from a tap of its own through ask(). The texts come from the page,
// already in the player's language; the shell books, replaces and cancels them by id. A booked
// reminder is an inexact alarm (no exact-alarm permission) kept in the preferences, so
// ReminderReceiver can show it and re-book the rest after a restart; each launch re-books too.
final class Notifications {

    static final String CHANNEL = "reminders";
    private static final String BOOKED = "ps.reminders";
    private static final String ASKED = "asked";

    /** Called with every new state, and after ask() even when nothing changed. */
    Consumer<JSONObject> onChange = (s) -> {};

    private final Context context;
    private final SharedPreferences prefs;
    private final ActivityResultLauncher<String> permission;
    private volatile String status;

    Notifications(AppCompatActivity activity) {
        context = activity.getApplicationContext();
        prefs = context.getSharedPreferences(BOOKED, Context.MODE_PRIVATE);
        // registered while the activity is being created, as the result API asks
        permission = activity.registerForActivityResult(new ActivityResultContracts.RequestPermission(), (granted) -> {
            prefs.edit().putBoolean(ASKED, true).apply();
            refresh(true);
        });
        status = read();
        // a book restored from a backup on a new phone has no alarms yet; booking one again
        // replaces the old alarm (same PendingIntent), so doing it at every launch is safe
        rearm(context);
    }

    /** {"status": "unknown" | "on" | "off"}: 'unknown' while the system sheet was never shown. */
    String stateJson() {
        return "{\"status\":\"" + status + "\"}";
    }

    /** Reads the permission again; `always` pushes even when it did not change (an answer). */
    void refresh(boolean always) {
        String next = read();
        boolean changed = !next.equals(status);
        status = next;
        if (changed || always) {
            try {
                onChange.accept(new JSONObject().put("status", next));
            } catch (Exception ignored) {
                // JSONObject.put only throws on NaN
            }
        }
    }

    /** The system's permission sheet (Android 13 and later; before that reminders are on). */
    void ask() {
        if (Build.VERSION.SDK_INT >= 33 && !granted()) {
            permission.launch(Manifest.permission.POST_NOTIFICATIONS);
        } else {
            refresh(true);
        }
    }

    /** Books a reminder at `at` (ms since 1970), replacing one with the same id. Only when on. */
    void schedule(String id, long at, String title, String body) {
        if (!"on".equals(status) || id == null || id.isEmpty() || at <= System.currentTimeMillis()) return;
        try {
            JSONObject entry = new JSONObject().put("at", at).put("title", title).put("body", body);
            prefs.edit().putString("r." + id, entry.toString()).apply();
        } catch (Exception ignored) {
            return;
        }
        arm(context, id, at);
    }

    void cancel(String id) {
        if (id == null) return;
        prefs.edit().remove("r." + id).apply();
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(intent(context, id));
    }

    private String read() {
        if (Build.VERSION.SDK_INT >= 33 && !granted()) return prefs.getBoolean(ASKED, false) ? "off" : "unknown";
        return NotificationManagerCompat.from(context).areNotificationsEnabled() ? "on" : "off";
    }

    private boolean granted() {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    // ----- shared with ReminderReceiver -----

    static void arm(Context context, String id, long at) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(context, id));
    }

    /** One PendingIntent per id: the id rides in the data, so two reminders never replace each other. */
    static PendingIntent intent(Context context, String id) {
        Intent i = new Intent(context, ReminderReceiver.class)
            .setAction(ReminderReceiver.FIRE)
            .setData(Uri.parse("potionsiege://reminder/" + Uri.encode(id)));
        return PendingIntent.getBroadcast(context, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** The booked reminder for an id, taken out of the book; null when it was cancelled. */
    static JSONObject take(Context context, String id) {
        SharedPreferences p = context.getSharedPreferences(BOOKED, Context.MODE_PRIVATE);
        String text = p.getString("r." + id, null);
        p.edit().remove("r." + id).apply();
        try {
            return text == null ? null : new JSONObject(text);
        } catch (Exception e) {
            return null;
        }
    }

    /** After a restart: books every reminder still ahead again and drops the rest. */
    static void rearm(Context context) {
        SharedPreferences p = context.getSharedPreferences(BOOKED, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        SharedPreferences.Editor edit = p.edit();
        Iterator<String> keys = p.getAll().keySet().iterator();
        while (keys.hasNext()) {
            String key = keys.next();
            if (!key.startsWith("r.")) continue;
            try {
                long at = new JSONObject(p.getString(key, "{}")).getLong("at");
                if (at > now) arm(context, key.substring(2), at);
                else edit.remove(key);
            } catch (Exception e) {
                edit.remove(key);
            }
        }
        edit.apply();
    }

    /** The one channel, named after the game (no text to translate). */
    static void channel(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        String name = context.getString(R.string.app_name);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_DEFAULT));
    }
}
