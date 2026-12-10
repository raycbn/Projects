package com.pedalmap.app.plugins;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.pedalmap.app.RideTrackingService;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONException;

/** Puente web ↔ servicio de grabación en segundo plano. */
@CapacitorPlugin(name = "RideTracking")
public class RideTrackingPlugin extends Plugin {

  @PluginMethod
  public void start(PluginCall call) {
    if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
        != PackageManager.PERMISSION_GRANTED) {
      call.reject("permission", "location");
      return;
    }
    Intent i = new Intent(getContext(), RideTrackingService.class);
    i.putExtra(RideTrackingService.EXTRA_TITLE, call.getString("title", "PedalMap · grabando salida"));
    try {
      ContextCompat.startForegroundService(getContext(), i);
      call.resolve();
    } catch (Exception e) {
      call.reject("start_failed", e);
    }
  }

  @PluginMethod
  public void stop(PluginCall call) {
    getContext().stopService(new Intent(getContext(), RideTrackingService.class));
    call.resolve();
  }

  @PluginMethod
  public void drain(PluginCall call) {
    List<double[]> copy;
    synchronized (RideTrackingServiceAccess.buffer()) {
      copy = new ArrayList<>(RideTrackingServiceAccess.buffer());
      RideTrackingServiceAccess.buffer().clear();
    }
    JSArray points = new JSArray();
    for (double[] p : copy) {
      JSObject o = new JSObject();
      o.put("lat", p[0]);
      o.put("lng", p[1]);
      if (!Double.isNaN(p[2])) o.put("alt", p[2]);
      if (!Double.isNaN(p[3])) o.put("acc", p[3]);
      o.put("time", (long) p[4]);
      points.put(o);
    }
    JSObject res = new JSObject();
    res.put("points", points);
    res.put("running", RideTrackingServiceAccess.running());
    call.resolve(res);
  }
}
