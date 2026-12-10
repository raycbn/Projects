package com.pedalmap.app.plugins;

import com.pedalmap.app.RideTrackingServiceBridge;
import java.util.List;

/** Acceso desde el paquete de plugins al búfer del servicio. */
final class RideTrackingServiceAccess {
  private RideTrackingServiceAccess() {}
  static List<double[]> buffer() { return RideTrackingServiceBridge.buffer(); }
  static boolean running() { return RideTrackingServiceBridge.running(); }
}
