package com.pedalmap.app;

import java.util.List;

/** Expone el búfer y el estado del servicio (campos de paquete) a otros paquetes. */
public final class RideTrackingServiceBridge {
  private RideTrackingServiceBridge() {}
  public static List<double[]> buffer() { return RideTrackingService.BUFFER; }
  public static boolean running() { return RideTrackingService.running; }
}
