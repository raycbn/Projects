package com.pedalmap.recording;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileWriter;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Properties;

/**
 * Ficheros de la grabación en curso, en {@code filesDir/recording/}. Los lee la app
 * (com.pedalmap.app.plugins.RecordingFiles), así que el formato es un contrato:
 * <ul>
 *   <li>{@code points.csv}: una línea por fix, {@code tiempoMs,lat,lng,altitud,precision}
 *       (altitud y precisión pueden ir vacías).</li>
 *   <li>{@code state.properties}: {@code status} (recording | paused | stopped), {@code activityId},
 *       {@code startedAt} (ms), {@code updatedAt} (ms), {@code count} (puntos escritos).</li>
 * </ul>
 * Solo Java puro (sin org.json) para poder probarlo en la JVM.
 */
public final class TrackLog {
  public static final String DIR = "recording";
  public static final String POINTS = "points.csv";
  public static final String STATE = "state.properties";

  public static final String RECORDING = "recording";
  public static final String PAUSED = "paused";
  public static final String STOPPED = "stopped";

  private final File dir;

  public TrackLog(File filesDir) {
    this.dir = new File(filesDir, DIR);
  }

  public static String formatPoint(long timeMs, double lat, double lng, Double altitude, Float accuracy) {
    StringBuilder sb = new StringBuilder();
    sb.append(timeMs).append(',')
      .append(String.format(Locale.ROOT, "%.7f", lat)).append(',')
      .append(String.format(Locale.ROOT, "%.7f", lng)).append(',');
    if (altitude != null && !altitude.isNaN() && !altitude.isInfinite()) {
      sb.append(String.format(Locale.ROOT, "%.1f", altitude));
    }
    sb.append(',');
    if (accuracy != null && !accuracy.isNaN() && !accuracy.isInfinite()) {
      sb.append(String.format(Locale.ROOT, "%.1f", accuracy));
    }
    return sb.toString();
  }

  public synchronized Properties readState() {
    Properties p = new Properties();
    File f = new File(dir, STATE);
    if (!f.exists()) return p;
    try (InputStream in = new FileInputStream(f)) {
      p.load(in);
    } catch (IOException ignored) {
      // Estado ilegible: se trata como si no hubiera grabación.
    }
    return p;
  }

  public synchronized void writeState(Properties p) throws IOException {
    ensureDir();
    File tmp = new File(dir, STATE + ".tmp");
    try (OutputStream out = new FileOutputStream(tmp)) {
      p.store(out, null);
    }
    File target = new File(dir, STATE);
    if (!tmp.renameTo(target)) {
      // renameTo no sobrescribe en todos los sistemas de ficheros.
      //noinspection ResultOfMethodCallIgnored
      target.delete();
      if (!tmp.renameTo(target)) throw new IOException("No se pudo guardar el estado");
    }
  }

  /** Empieza una grabación nueva (borra puntos de otra) o continúa la misma actividad. */
  public synchronized Properties begin(String activityId, long nowMs) throws IOException {
    Properties p = readState();
    boolean same = activityId != null && activityId.equals(p.getProperty("activityId"))
      && !STOPPED.equals(p.getProperty("status"));
    if (!same) {
      ensureDir();
      //noinspection ResultOfMethodCallIgnored
      new File(dir, POINTS).delete();
      p = new Properties();
      p.setProperty("activityId", activityId == null ? "" : activityId);
      p.setProperty("startedAt", Long.toString(nowMs));
      p.setProperty("count", "0");
    }
    p.setProperty("status", RECORDING);
    p.setProperty("updatedAt", Long.toString(nowMs));
    writeState(p);
    return p;
  }

  public synchronized void setStatus(String status, long nowMs) throws IOException {
    Properties p = readState();
    if (p.getProperty("activityId") == null) return;
    p.setProperty("status", status);
    p.setProperty("updatedAt", Long.toString(nowMs));
    writeState(p);
  }

  public synchronized void append(String line, long nowMs) throws IOException {
    ensureDir();
    try (FileWriter w = new FileWriter(new File(dir, POINTS), true)) {
      w.write(line);
      w.write('\n');
    }
    Properties p = readState();
    long count = parseLong(p.getProperty("count"), 0) + 1;
    p.setProperty("count", Long.toString(count));
    p.setProperty("updatedAt", Long.toString(nowMs));
    writeState(p);
  }

  static long parseLong(String s, long fallback) {
    if (s == null) return fallback;
    try {
      return Long.parseLong(s.trim());
    } catch (NumberFormatException e) {
      return fallback;
    }
  }

  private void ensureDir() throws IOException {
    if (!dir.exists() && !dir.mkdirs()) throw new IOException("No se pudo crear " + dir);
  }
}
