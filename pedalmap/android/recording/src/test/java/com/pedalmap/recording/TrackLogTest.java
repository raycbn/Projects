package com.pedalmap.recording;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;

import java.io.File;
import java.nio.file.Files;
import java.util.List;
import java.util.Properties;
import org.junit.Test;

public class TrackLogTest {
  @Test
  public void formatsPointsWithDotDecimalsAndOptionalFields() {
    assertEquals("1700000000000,40.4167754,-3.7037902,655.3,4.0",
      TrackLog.formatPoint(1700000000000L, 40.4167754, -3.7037902, 655.31, 4f));
    assertEquals("1,1.0000000,2.0000000,,", TrackLog.formatPoint(1L, 1, 2, null, null));
    assertEquals("1,1.0000000,2.0000000,,", TrackLog.formatPoint(1L, 1, 2, Double.NaN, Float.NaN));
  }

  @Test
  public void continuesSameActivityAndResetsForANewOne() throws Exception {
    File dir = Files.createTempDirectory("rec").toFile();
    TrackLog log = new TrackLog(dir);
    log.begin("a1", 1000);
    log.append(TrackLog.formatPoint(1001, 1, 2, null, null), 1001);
    log.append(TrackLog.formatPoint(1002, 1, 2, null, null), 1002);
    log.setStatus(TrackLog.PAUSED, 1003);

    Properties resumed = log.begin("a1", 2000);
    assertEquals("2", resumed.getProperty("count"));
    assertEquals("1000", resumed.getProperty("startedAt"));
    assertEquals(TrackLog.RECORDING, resumed.getProperty("status"));
    List<String> lines = Files.readAllLines(new File(dir, "recording/points.csv").toPath());
    assertEquals(2, lines.size());

    Properties fresh = log.begin("a2", 3000);
    assertEquals("0", fresh.getProperty("count"));
    assertEquals("3000", fresh.getProperty("startedAt"));
    assertFalse(new File(dir, "recording/points.csv").exists());
  }

  @Test
  public void aStoppedRecordingIsNotContinued() throws Exception {
    File dir = Files.createTempDirectory("rec").toFile();
    TrackLog log = new TrackLog(dir);
    log.begin("a1", 1000);
    log.append(TrackLog.formatPoint(1001, 1, 2, null, null), 1001);
    log.setStatus(TrackLog.STOPPED, 1002);
    assertEquals("0", log.begin("a1", 2000).getProperty("count"));
  }
}
