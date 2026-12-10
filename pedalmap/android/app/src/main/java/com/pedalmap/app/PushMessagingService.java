package com.pedalmap.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Avisos push (FCM). Con la app cerrada, Android muestra la notificación solo y al tocarla
 * abre MainActivity con los datos («path»). Con la app abierta, la mostramos aquí.
 */
public class PushMessagingService extends FirebaseMessagingService {

  public static final String CHANNEL_ID = "avisos";
  public static final String EXTRA_PATH = "path";

  public static void ensureChannel(Context ctx) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    NotificationManager nm = ctx.getSystemService(NotificationManager.class);
    if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
    NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Avisos", NotificationManager.IMPORTANCE_DEFAULT);
    ch.setDescription("Viento, seguidores y novedades de tus rutas");
    nm.createNotificationChannel(ch);
  }

  @Override
  public void onNewToken(String token) {
    // El token nuevo se registra al abrir la app (PushPlugin.getToken desde la web).
    getSharedPreferences("pm_push", MODE_PRIVATE).edit().putBoolean("token_changed", true).apply();
  }

  @Override
  public void onMessageReceived(RemoteMessage message) {
    ensureChannel(this);
    Map<String, String> data = message.getData();
    RemoteMessage.Notification n = message.getNotification();
    String title = n != null && n.getTitle() != null ? n.getTitle() : data.getOrDefault("title", "PedalMap");
    String body = n != null && n.getBody() != null ? n.getBody() : data.getOrDefault("body", "");
    String path = data.getOrDefault(EXTRA_PATH, "/");
    String tag = data.getOrDefault("tag", "");

    Intent open = new Intent(this, MainActivity.class);
    open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    open.putExtra(EXTRA_PATH, path);
    open.putExtra("pm_push", true);
    PendingIntent pi = PendingIntent.getActivity(
        this, (tag + path).hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
        .setSmallIcon(R.drawable.ic_stat_ride)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
        .setAutoCancel(true)
        .setContentIntent(pi);
    try {
      NotificationManagerCompat.from(this).notify(tag.isEmpty() ? null : tag, 7100, b.build());
    } catch (SecurityException ignored) {
      // Sin permiso de notificaciones: no se muestra.
    }
  }
}
