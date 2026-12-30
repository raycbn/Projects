package com.pedalmap.app.plugins;

import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.integrity.IntegrityManagerFactory;
import com.google.android.play.core.integrity.StandardIntegrityManager;
import com.google.android.play.core.integrity.StandardIntegrityManager.PrepareIntegrityTokenRequest;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenProvider;
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenRequest;

/**
 * A06 · Play Integrity (API estándar, cupo gratis).
 *
 * requestToken({ requestHash }) → { token }. El Worker decodifica el token y comprueba
 * que lo pidió nuestra app de Play en un dispositivo íntegro para esa acción y cuenta.
 * El número de proyecto de Cloud sale de google-services.json (gcm_defaultSenderId),
 * que debe estar vinculado en Play Console → Integridad de la app.
 * La web solo lo llama con VITE_PLAY_INTEGRITY=true; si algo falla, la petición sigue sin token.
 */
@CapacitorPlugin(name = "PlayIntegrity")
public class PlayIntegrityPlugin extends Plugin {

  private static final String TAG = "PedalMap Integrity";
  private static final int MAX_REQUEST_HASH = 500;
  private StandardIntegrityTokenProvider provider;
  private boolean preparing = false;

  private long cloudProjectNumber() {
    int id = getContext().getResources().getIdentifier("gcm_defaultSenderId", "string", getContext().getPackageName());
    if (id == 0) return 0L;
    try {
      return Long.parseLong(getContext().getString(id).trim());
    } catch (NumberFormatException e) {
      return 0L;
    }
  }

  @PluginMethod
  public void requestToken(PluginCall call) {
    String requestHash = call.getString("requestHash", "");
    if (requestHash == null || requestHash.isEmpty() || requestHash.length() > MAX_REQUEST_HASH) {
      call.reject("requestHash no válido", "INVALID_ARGUMENT");
      return;
    }
    StandardIntegrityTokenProvider ready = provider;
    if (ready != null) {
      request(ready, requestHash, call, true);
      return;
    }
    prepare(requestHash, call);
  }

  private synchronized void prepare(String requestHash, PluginCall call) {
    long project = cloudProjectNumber();
    if (project == 0L) {
      call.reject("Sin proyecto de Cloud para Play Integrity", "NOT_CONFIGURED");
      return;
    }
    if (preparing) {
      call.reject("Play Integrity se está preparando", "BUSY");
      return;
    }
    preparing = true;
    StandardIntegrityManager manager = IntegrityManagerFactory.createStandard(getContext());
    manager.prepareIntegrityToken(PrepareIntegrityTokenRequest.builder().setCloudProjectNumber(project).build())
        .addOnSuccessListener(p -> {
          synchronized (PlayIntegrityPlugin.this) {
            provider = p;
            preparing = false;
          }
          request(p, requestHash, call, false);
        })
        .addOnFailureListener(e -> {
          synchronized (PlayIntegrityPlugin.this) {
            preparing = false;
          }
          Log.w(TAG, "prepare failed: " + e.getClass().getSimpleName());
          call.reject("Play Integrity no disponible", "UNAVAILABLE");
        });
  }

  private void request(StandardIntegrityTokenProvider p, String requestHash, PluginCall call, boolean retryOnFailure) {
    p.request(StandardIntegrityTokenRequest.builder().setRequestHash(requestHash).build())
        .addOnSuccessListener(response -> {
          JSObject ret = new JSObject();
          ret.put("token", response.token());
          call.resolve(ret);
        })
        .addOnFailureListener(e -> {
          Log.w(TAG, "request failed: " + e.getClass().getSimpleName());
          // El proveedor caduca (p. ej. INTEGRITY_TOKEN_PROVIDER_INVALID): se prepara otro una vez.
          synchronized (PlayIntegrityPlugin.this) {
            provider = null;
          }
          if (retryOnFailure) {
            prepare(requestHash, call);
          } else {
            call.reject("Play Integrity no disponible", "UNAVAILABLE");
          }
        });
  }
}
