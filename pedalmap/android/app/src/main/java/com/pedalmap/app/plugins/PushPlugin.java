package com.pedalmap.app.plugins;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.messaging.FirebaseMessaging;
import com.pedalmap.app.PushMessagingService;

/** Token FCM de este móvil, para que el servidor pueda enviarle avisos push. */
@CapacitorPlugin(name = "Push")
public class PushPlugin extends Plugin {

  @PluginMethod
  public void getToken(PluginCall call) {
    PushMessagingService.ensureChannel(getContext());
    try {
      FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
        if (!task.isSuccessful() || task.getResult() == null) {
          call.reject("token_failed");
          return;
        }
        JSObject ret = new JSObject();
        ret.put("token", task.getResult());
        call.resolve(ret);
      });
    } catch (Exception e) {
      call.reject("token_failed", e);
    }
  }

  @PluginMethod
  public void deleteToken(PluginCall call) {
    try {
      FirebaseMessaging.getInstance().deleteToken().addOnCompleteListener(task -> call.resolve());
    } catch (Exception e) {
      call.resolve();
    }
  }
}
