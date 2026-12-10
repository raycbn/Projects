package com.pedalmap.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Grabación de salidas en segundo plano: servicio en primer plano (tipo «location») que
 * sigue leyendo el GPS con la pantalla bloqueada y muestra km y tiempo en una notificación.
 * Los puntos se acumulan aquí y la web los recoge con RideTrackingPlugin.drain().
 */
public class RideTrackingService extends Service implements LocationListener {
  private static final String TAG = "RideTracking";
  private static final String CHANNEL_ID = "ride_tracking";
  private static final int NOTIFICATION_ID = 4711;
  private static final int MAX_BUFFER = 50000;

  public static final String EXTRA_TITLE = "title";

  static final List<double[]> BUFFER = new ArrayList<>();
  static volatile boolean running = false;

  private LocationManager locationManager;
  private String title = "PedalMap";
  private double distanceMeters = 0;
  private Location last;
  private long startedElapsed;
  private long lastNotifyAt = 0;

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent != null && intent.getStringExtra(EXTRA_TITLE) != null) {
      title = intent.getStringExtra(EXTRA_TITLE);
    }
    createChannel();
    Notification notification = buildNotification();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
    } else {
      startForeground(NOTIFICATION_ID, notification);
    }
    if (!running) {
      running = true;
      startedElapsed = SystemClock.elapsedRealtime();
      startUpdates();
    }
    return START_STICKY;
  }

  private void startUpdates() {
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
        != PackageManager.PERMISSION_GRANTED) {
      Log.w(TAG, "sin permiso de ubicación precisa");
      stopSelf();
      return;
    }
    locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
    try {
      locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this, Looper.getMainLooper());
    } catch (Exception e) {
      Log.w(TAG, "GPS no disponible", e);
    }
  }

  @Override
  public void onLocationChanged(@NonNull Location loc) {
    if (last != null && loc.hasAccuracy() && loc.getAccuracy() <= 35f) {
      distanceMeters += last.distanceTo(loc);
    }
    if (!loc.hasAccuracy() || loc.getAccuracy() <= 35f) last = loc;
    synchronized (BUFFER) {
      if (BUFFER.size() < MAX_BUFFER) {
        BUFFER.add(new double[] {
          loc.getLatitude(),
          loc.getLongitude(),
          loc.hasAltitude() ? loc.getAltitude() : Double.NaN,
          loc.hasAccuracy() ? loc.getAccuracy() : Double.NaN,
          (double) loc.getTime(),
        });
      }
    }
    long now = SystemClock.elapsedRealtime();
    if (now - lastNotifyAt > 10_000) {
      lastNotifyAt = now;
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.notify(NOTIFICATION_ID, buildNotification());
    }
  }

  @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
  @Override public void onProviderEnabled(@NonNull String provider) {}
  @Override public void onProviderDisabled(@NonNull String provider) {}

  private Notification buildNotification() {
    Intent open = new Intent(this, MainActivity.class);
    open.setAction(Intent.ACTION_VIEW);
    open.setData(Uri.parse("https://pedalmap.es/actividad"));
    open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent pi = PendingIntent.getActivity(
      this, 4712, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    long secs = startedElapsed > 0 ? (SystemClock.elapsedRealtime() - startedElapsed) / 1000 : 0;
    String text = String.format(Locale.getDefault(), "%.1f km · %d:%02d:%02d",
      distanceMeters / 1000.0, secs / 3600, (secs % 3600) / 60, secs % 60);
    return new NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_ride)
      .setContentTitle(title)
      .setContentText(text)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setContentIntent(pi)
      .build();
  }

  private void createChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
    NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Grabación de salidas", NotificationManager.IMPORTANCE_LOW);
    ch.setDescription("Muestra la salida en curso mientras PedalMap graba el GPS");
    ch.setShowBadge(false);
    nm.createNotificationChannel(ch);
  }

  @Override
  public void onDestroy() {
    running = false;
    if (locationManager != null) {
      try { locationManager.removeUpdates(this); } catch (Exception ignored) {}
    }
    super.onDestroy();
  }

  @Override public IBinder onBind(Intent intent) { return null; }
}
