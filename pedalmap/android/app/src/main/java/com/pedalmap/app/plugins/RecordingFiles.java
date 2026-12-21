package com.pedalmap.app.plugins;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileReader;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;

/**
 * Lee los ficheros que escribe el servicio de grabación (módulo :recording, clase TrackLog):
 * {@code filesDir/recording/points.csv} y {@code state.properties}. Java puro para los tests JVM.
 */
public final class RecordingFiles {
  public static final int MAX_POINTS_PER_READ = 5000;

  /** Un fix GPS: tiempo en ms, lat, lng y altitud/precisión opcionales (NaN si faltan). */
  public static final class Point {
    public final long time;
    public final double lat;
    public final double lng;
    public final double altitude;
    public final double accuracy;

    Point(long time, double lat, double lng, double altitude, double accuracy) {
      this.time = time;
      this.lat = lat;
      this.lng = lng;
      this.altitude = altitude;
      this.accuracy = accuracy;
    }
  }

  private final File dir;

  public RecordingFiles(File filesDir) {
    this.dir = new File(filesDir, "recording");
  }

  public Properties readState() {
    Properties p = new Properties();
    File f = new File(dir, "state.properties");
    if (!f.exists()) return p;
    try (InputStream in = new FileInputStream(f)) {
      p.load(in);
    } catch (IOException ignored) {
      // Ilegible = sin grabación.
    }
    return p;
  }

  /** Puntos desde el índice {@code from} (0 = el primero), como mucho {@code max}. */
  public List<Point> readPoints(int from, int max) {
    List<Point> out = new ArrayList<>();
    File f = new File(dir, "points.csv");
    if (!f.exists()) return out;
    try (BufferedReader r = new BufferedReader(new FileReader(f))) {
      String line;
      int index = 0;
      while ((line = r.readLine()) != null) {
        if (line.isEmpty()) continue;
        if (index++ < from) continue;
        Point p = parse(line);
        if (p != null) out.add(p);
        else out.add(null); // mantiene los índices alineados con el contador del servicio
        if (out.size() >= max) break;
      }
    } catch (IOException ignored) {
      // Devuelve lo leído.
    }
    return out;
  }

  /** Línea {@code tiempoMs,lat,lng,altitud,precision}; null si está corrupta. */
  public static Point parse(String line) {
    String[] parts = line.split(",", -1);
    if (parts.length < 3) return null;
    try {
      long t = Long.parseLong(parts[0].trim());
      double lat = Double.parseDouble(parts[1].trim());
      double lng = Double.parseDouble(parts[2].trim());
      if (Double.isNaN(lat) || Double.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
      return new Point(t, lat, lng, optional(parts, 3), optional(parts, 4));
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private static double optional(String[] parts, int i) {
    if (parts.length <= i || parts[i].trim().isEmpty()) return Double.NaN;
    try {
      return Double.parseDouble(parts[i].trim());
    } catch (NumberFormatException e) {
      return Double.NaN;
    }
  }

  public void clear() {
    //noinspection ResultOfMethodCallIgnored
    new File(dir, "points.csv").delete();
    //noinspection ResultOfMethodCallIgnored
    new File(dir, "state.properties").delete();
  }
}
