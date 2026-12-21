package com.pedalmap.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.pedalmap.app.plugins.RecordingFiles;
import java.io.File;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class RecordingFilesTest {
  @Test
  public void parsesTheServiceFormat() {
    RecordingFiles.Point p = RecordingFiles.parse("1700000000000,40.4167754,-3.7037902,655.3,4.0");
    assertEquals(1700000000000L, p.time);
    assertEquals(40.4167754, p.lat, 1e-9);
    assertEquals(-3.7037902, p.lng, 1e-9);
    assertEquals(655.3, p.altitude, 1e-9);
    assertEquals(4.0, p.accuracy, 1e-9);

    RecordingFiles.Point bare = RecordingFiles.parse("1,1.0,2.0,,");
    assertTrue(Double.isNaN(bare.altitude));
    assertTrue(Double.isNaN(bare.accuracy));
  }

  @Test
  public void rejectsCorruptLines() {
    assertNull(RecordingFiles.parse("basura"));
    assertNull(RecordingFiles.parse("1,95.0,2.0,,"));
    assertNull(RecordingFiles.parse("x,1.0,2.0,,"));
  }

  @Test
  public void readsFromAnIndexKeepingPositionsAndState() throws Exception {
    File files = Files.createTempDirectory("rec").toFile();
    File dir = new File(files, "recording");
    assertTrue(dir.mkdirs());
    Files.write(new File(dir, "points.csv").toPath(),
      Arrays.asList("1,1.0,2.0,,", "2,1.1,2.1,,", "roto", "4,1.3,2.3,10.0,5.0"));
    Files.write(new File(dir, "state.properties").toPath(),
      Arrays.asList("status=paused", "activityId=abc", "count=4"));

    RecordingFiles rf = new RecordingFiles(files);
    List<RecordingFiles.Point> tail = rf.readPoints(1, 100);
    assertEquals(3, tail.size());
    assertEquals(2L, tail.get(0).time);
    assertNull(tail.get(1));
    assertEquals(4L, tail.get(2).time);
    assertEquals(1, rf.readPoints(0, 1).size());
    assertEquals("paused", rf.readState().getProperty("status"));
    assertEquals("abc", rf.readState().getProperty("activityId"));

    rf.clear();
    assertEquals(0, rf.readPoints(0, 100).size());
    assertTrue(rf.readState().isEmpty());
  }
}
