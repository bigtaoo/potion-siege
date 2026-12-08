package com.gamestao.potionsiege;

import android.Manifest;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONObject;

// Shows a booked reminder when its alarm fires, and books them all again after the phone restarts
// or the app is updated (alarms do not survive either). See Notifications.java.
public class ReminderReceiver extends BroadcastReceiver {

    static final String FIRE = "com.gamestao.potionsiege.REMINDER";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            Notifications.rearm(context);
            return;
        }
        if (!FIRE.equals(action) || intent.getData() == null) return;
        String id = Uri.decode(intent.getData().getLastPathSegment());
        JSONObject entry = Notifications.take(context, id);
        if (entry == null) return;
        if (android.os.Build.VERSION.SDK_INT >= 33
            && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        Notifications.channel(context);
        Intent open = new Intent(context, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(context, Notifications.CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_potion)
            .setContentTitle(entry.optString("title"))
            .setContentText(entry.optString("body"))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(entry.optString("body")))
            .setContentIntent(tap)
            .setAutoCancel(true);
        try {
            NotificationManagerCompat.from(context).notify(id.hashCode(), b.build());
        } catch (SecurityException ignored) {
            // the permission went away between the check and the post
        }
    }
}
