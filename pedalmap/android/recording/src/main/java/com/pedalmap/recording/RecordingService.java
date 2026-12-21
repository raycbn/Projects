package com.pedalmap.recording;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import java.io.IOException;
import java.util.Properties;

/**
 * Servicio en primer plano que graba la salida con la pantalla apagada (A04).
 *
 * <p>Lo arranca el usuario con la app abierta (botón «Iniciar GPS»), así que el permiso de
 * ubicación «mientras se usa la app» basta. Cada fix se escribe en disco al momento
 * ({@link TrackLog}); si Android mata la app, al volver a abrirla la web recupera los puntos.
 * Con {@code START_STICKY}, si el sistema mata el servicio lo recrea y sigue grabando.
 *
 * <p>Notificación fija con «Pausar»/«Reanudar» (al propio servicio) y «Terminar», que abre la
 * app en {@code /actividad?finalizar=1} para que la web guarde la actividad.
 */
public class RecordingService extends Service implements LocationListener {
  private static final String TAG = "PedalMap Recording";
  public static final String ACTION_START = "com.pedalmap.recording.START";
  public static final String ACTION_PAUSE = "com.pedalmap.recording.PAUSE";
  public static final String ACTION_RESUME = "com.pedalmap.recording.RESUME";
  public static final String ACTION_STOP = "com.pedalmap.recording.STOP";
  public static final String EXTRA_ACTIVITY_ID = "activityId";

  private static final String CHANNEL_ID = "grabacion";
  private static final int NOTIFICATION_ID = 4704;
  private static final long MIN_INTERVAL_MS = 1000L;

  private TrackLog log;
  private LocationManager locationManager;
  private boolean listening = false;

  @Override
  public void onCreate() {
    super.onCreate();
    log = new TrackLog(getFilesDir());
    locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
    createChannel();
  }

  @Override
  public int onStartCommand(@Nullable Intent intent, int flags, int startId) {
    String action = intent != null ? intent.getAction() : null;
    long now = System.currentTimeMillis();
    try {
      if (ACTION_START.equals(action)) {
        Properties p = log.begin(intent.getStringExtra(EXTRA_ACTIVITY_ID), now);
        if (!goForeground(p, true)) return START_NOT_STICKY;
        startListening();
      } else if (ACTION_PAUSE.equals(action)) {
        stopListening();
        log.setStatus(TrackLog.PAUSED, now);
        if (!goForeground(log.readState(), false)) return START_NOT_STICKY;
      } else if (ACTION_RESUME.equals(action)) {
        log.setStatus(TrackLog.RECORDING, now);
        if (!goForeground(log.readState(), true)) return START_NOT_STICKY;
        startListening();
      } else if (ACTION_STOP.equals(action)) {
        stopListening();
        log.setStatus(TrackLog.STOPPED, now);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
        return START_NOT_STICKY;
      } else {
        // Recreado por el sistema (START_STICKY): sigue donde estaba.
        Properties p = log.readState();
        String status = p.getProperty("status");
        if (TrackLog.RECORDING.equals(status)) {
          if (!goForeground(p, true)) return START_NOT_STICKY;
          startListening();
        } else if (TrackLog.PAUSED.equals(status)) {
          if (!goForeground(p, false)) return START_NOT_STICKY;
        } else {
          stopSelf();
          return START_NOT_STICKY;
        }
      }
    } catch (IOException e) {
      Log.e(TAG, "estado de la grabación", e);
    }
    return START_STICKY;
  }

  private boolean goForeground(Properties state, boolean recording) {
    Notification n = buildNotification(state, recording);
    try {
      int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
        ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
      ServiceCompat.startForeground(this, NOTIFICATION_ID, n, type);
      return true;
    } catch (RuntimeException e) {
      // Sin permiso de ubicación, o Android no deja arrancarlo desde segundo plano.
      Log.w(TAG, "no se pudo pasar a primer plano", e);
      stopListening();
      stopSelf();
      return false;
    }
  }

  private void startListening() {
    if (listening || locationManager == null) return;
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
      != PackageManager.PERMISSION_GRANTED) {
      Log.w(TAG, "sin permiso de ubicación precisa");
      return;
    }
    try {
      locationManager.requestLocationUpdates(
        LocationManager.GPS_PROVIDER, MIN_INTERVAL_MS, 0f, this, Looper.getMainLooper());
      listening = true;
    } catch (RuntimeException e) {
      Log.w(TAG, "GPS no disponible", e);
    }
  }

  private void stopListening() {
    if (!listening || locationManager == null) return;
    try {
      locationManager.removeUpdates(this);
    } catch (RuntimeException ignored) {
      // Nada que parar.
    }
    listening = false;
  }

  @Override
  public void onLocationChanged(@NonNull Location location) {
    Double alt = location.hasAltitude() ? location.getAltitude() : null;
    Float acc = location.hasAccuracy() ? location.getAccuracy() : null;
    long t = location.getTime() > 0 ? location.getTime() : System.currentTimeMillis();
    try {
      log.append(TrackLog.formatPoint(t, location.getLatitude(), location.getLongitude(), alt, acc),
        System.currentTimeMillis());
    } catch (IOException e) {
      Log.e(TAG, "no se pudo guardar el punto", e);
    }
  }

  // Android < 10 llama a estos métodos (abstractos allí).
  @Override
  public void onProviderEnabled(@NonNull String provider) { }

  @Override
  public void onProviderDisabled(@NonNull String provider) { }

  @SuppressWarnings("deprecation")
  @Override
  public void onStatusChanged(String provider, int status, android.os.Bundle extras) { }

  @Override
  public void onDestroy() {
    stopListening();
    super.onDestroy();
  }

  @Nullable
  @Override
  public IBinder onBind(Intent intent) {
    return null;
  }

  private void createChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
    NotificationChannel ch = new NotificationChannel(
      CHANNEL_ID, "Grabación de salidas", NotificationManager.IMPORTANCE_LOW);
    ch.setDescription("Aviso fijo mientras PedalMap graba una salida con GPS");
    ch.setShowBadge(false);
    nm.createNotificationChannel(ch);
  }

  private Notification buildNotification(Properties state, boolean recording) {
    long startedAt = TrackLog.parseLong(state.getProperty("startedAt"), System.currentTimeMillis());
    NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(smallIcon())
      .setContentTitle(recording ? "Grabando salida" : "Salida en pausa")
      .setContentText(recording
        ? "PedalMap sigue grabando con la pantalla apagada"
        : "Toca «Reanudar» para seguir grabando")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setContentIntent(openApp("pedalmap://shortcut/record", 1));
    if (recording) {
      b.setWhen(startedAt).setShowWhen(true).setUsesChronometer(true);
      b.addAction(0, "Pausar", serviceAction(ACTION_PAUSE, 2));
    } else {
      b.setShowWhen(false);
      b.addAction(0, "Reanudar", serviceAction(ACTION_RESUME, 3));
    }
    b.addAction(0, "Terminar", openApp("pedalmap://shortcut/record_finish", 4));
    return b.build();
  }

  private int smallIcon() {
    int id = getResources().getIdentifier("ic_stat_pedalmap", "drawable", getPackageName());
    return id != 0 ? id : android.R.drawable.ic_menu_mylocation;
  }

  private PendingIntent serviceAction(String action, int requestCode) {
    Intent i = new Intent(this, RecordingService.class).setAction(action);
    return PendingIntent.getService(this, requestCode, i,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private PendingIntent openApp(String uri, int requestCode) {
    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(uri))
      .setPackage(getPackageName())
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    return PendingIntent.getActivity(this, requestCode, i,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }
}
