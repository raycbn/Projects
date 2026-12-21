package com.pedalmap.app.plugins;

import android.Manifest;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.List;
import java.util.Properties;

/**
 * Puente con el servicio de grabación en segundo plano (A04, módulo :recording).
 *
 * <p>El servicio solo está en el AAB si se compiló con -PrecordingService=true; si no,
 * {@code isAvailable} devuelve false y la web graba como siempre (con la pantalla encendida).
 * La app arranca el servicio por nombre de clase y lee sus ficheros ({@link RecordingFiles}),
 * así que no depende del módulo al compilar.
 */
@CapacitorPlugin(
  name = "ActivityRecorder",
  permissions = {
    @Permission(strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, alias = "location"),
    @Permission(strings = {Manifest.permission.POST_NOTIFICATIONS}, alias = "notifications")
  }
)
public class ActivityRecorderPlugin extends Plugin {
  private static final String TAG = "ActivityRecorder";
  private static final String SERVICE = "com.pedalmap.recording.RecordingService";
  private static final String ACTION_PREFIX = "com.pedalmap.recording.";

  private RecordingFiles files() {
    return new RecordingFiles(getContext().getFilesDir());
  }

  private Intent serviceIntent(String action) {
    return new Intent(ACTION_PREFIX + action)
      .setComponent(new ComponentName(getContext().getPackageName(), SERVICE));
  }

  private boolean serviceInstalled() {
    try {
      return getContext().getPackageManager().resolveService(serviceIntent("START"), 0) != null;
    } catch (RuntimeException e) {
      return false;
    }
  }

  private boolean hasFineLocation() {
    return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
      == PackageManager.PERMISSION_GRANTED;
  }

  @PluginMethod
  public void isAvailable(PluginCall call) {
    JSObject ret = new JSObject();
    ret.put("available", serviceInstalled());
    ret.put("location", hasFineLocation());
    call.resolve(ret);
  }

  /** Pide ubicación y, en Android 13+, notificaciones (para ver el aviso fijo). */
  @PluginMethod
  public void requestRecordingPermissions(PluginCall call) {
    if (hasFineLocation() && (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED)) {
      resolvePermissions(call);
      return;
    }
    String[] aliases = Build.VERSION.SDK_INT >= 33
      ? new String[] {"location", "notifications"} : new String[] {"location"};
    requestPermissionForAliases(aliases, call, "onPermissions");
  }

  @PermissionCallback
  private void onPermissions(PluginCall call) {
    resolvePermissions(call);
  }

  private void resolvePermissions(PluginCall call) {
    JSObject ret = new JSObject();
    ret.put("location", hasFineLocation());
    ret.put("notifications", Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED);
    call.resolve(ret);
  }

  @PluginMethod
  public void start(PluginCall call) {
    String activityId = call.getString("activityId");
    if (activityId == null || activityId.isEmpty()) {
      call.reject("Falta activityId");
      return;
    }
    if (!serviceInstalled()) {
      call.reject("unavailable");
      return;
    }
    if (!hasFineLocation()) {
      call.reject("permission");
      return;
    }
    try {
      ContextCompat.startForegroundService(getContext(),
        serviceIntent("START").putExtra("activityId", activityId));
      call.resolve();
    } catch (RuntimeException e) {
      Log.w(TAG, "start", e);
      call.reject("start_failed");
    }
  }

  @PluginMethod
  public void pause(PluginCall call) {
    send(call, "PAUSE");
  }

  @PluginMethod
  public void resume(PluginCall call) {
    send(call, "RESUME");
  }

  @PluginMethod
  public void stop(PluginCall call) {
    send(call, "STOP");
  }

  private void send(PluginCall call, String action) {
    if (!serviceInstalled()) {
      call.reject("unavailable");
      return;
    }
    try {
      if ("STOP".equals(action)) {
        getContext().startService(serviceIntent(action));
      } else {
        ContextCompat.startForegroundService(getContext(), serviceIntent(action));
      }
      call.resolve();
    } catch (RuntimeException e) {
      Log.w(TAG, action, e);
      call.reject("send_failed");
    }
  }

  @PluginMethod
  public void getState(PluginCall call) {
    Properties p = files().readState();
    JSObject ret = new JSObject();
    ret.put("status", p.getProperty("status", "idle"));
    ret.put("activityId", p.getProperty("activityId"));
    ret.put("count", parseInt(p.getProperty("count")));
    ret.put("startedAt", parseLong(p.getProperty("startedAt")));
    call.resolve(ret);
  }

  /** Puntos desde {@code from}; {@code next} es el índice para la siguiente llamada. */
  @PluginMethod
  public void getPoints(PluginCall call) {
    int from = Math.max(0, call.getInt("from", 0));
    List<RecordingFiles.Point> read = files().readPoints(from, RecordingFiles.MAX_POINTS_PER_READ);
    JSArray points = new JSArray();
    for (RecordingFiles.Point p : read) {
      if (p == null) continue;
      JSObject o = new JSObject();
      o.put("t", p.time);
      o.put("lat", p.lat);
      o.put("lng", p.lng);
      if (!Double.isNaN(p.altitude)) o.put("alt", p.altitude);
      if (!Double.isNaN(p.accuracy)) o.put("acc", p.accuracy);
      points.put(o);
    }
    JSObject ret = new JSObject();
    ret.put("points", points);
    ret.put("next", from + read.size());
    call.resolve(ret);
  }

  /** Borra la grabación del disco (la web lo llama tras guardar la actividad). */
  @PluginMethod
  public void clear(PluginCall call) {
    Properties p = files().readState();
    String status = p.getProperty("status");
    if ("recording".equals(status) || "paused".equals(status)) {
      call.reject("busy");
      return;
    }
    files().clear();
    call.resolve();
  }

  private static int parseInt(String s) {
    try {
      return s == null ? 0 : Integer.parseInt(s.trim());
    } catch (NumberFormatException e) {
      return 0;
    }
  }

  private static long parseLong(String s) {
    try {
      return s == null ? 0L : Long.parseLong(s.trim());
    } catch (NumberFormatException e) {
      return 0L;
    }
  }
}
