import { describe, expect, it } from 'vitest'
import { isCyclingSport, isoDurationSeconds, parseGpxPoints } from './polar'

describe('polar helpers', () => {
  it('parses ISO-8601 durations', () => {
    expect(isoDurationSeconds('PT1H32M10.5S')).toBe(5531)
    expect(isoDurationSeconds('PT45M')).toBe(2700)
    expect(isoDurationSeconds(undefined)).toBe(0)
  })

  it('detects cycling sports', () => {
    expect(isCyclingSport({ sport: 'CYCLING' })).toBe(true)
    expect(isCyclingSport({ sport: 'OTHER', detailed_sport_info: 'MOUNTAIN_BIKING' })).toBe(true)
    expect(isCyclingSport({ sport: 'RUNNING' })).toBe(false)
  })

  it('reads GPX track points with elevation and time', () => {
    const gpx = `<gpx><trk><trkseg>
      <trkpt lat="40.1" lon="-3.7"><ele>650.5</ele><time>2026-12-01T09:00:00Z</time></trkpt>
      <trkpt lon="-3.71" lat="40.11"/>
    </trkseg></trk></gpx>`
    const pts = parseGpxPoints(gpx)
    expect(pts[0]).toEqual({ lat: 40.1, lng: -3.7, ele: 650.5, time: '2026-12-01T09:00:00Z' })
    expect(pts).toHaveLength(2)
    expect(pts[1]).toEqual({ lat: 40.11, lng: -3.71, ele: undefined, time: undefined })
  })
})

describe('Polar connection lookup', () => {
  it('lists Polar among stored GPS connections so sync finds the token', async () => {
    const { STORED_GPS_PROVIDERS } = await import('../firestore')
    expect(STORED_GPS_PROVIDERS).toContain('polar')
  })
})

describe('Polar stored token', () => {
  it('accepts a Polar connection without refresh token, but not other providers', async () => {
    const { isUsableGpsConnection } = await import('../firestore')
    expect(isUsableGpsConnection('polar', 'tok', '', 2_000_000_000)).toBe(true)
    expect(isUsableGpsConnection('wahoo', 'tok', '', 2_000_000_000)).toBe(false)
    expect(isUsableGpsConnection('polar', '', '', 2_000_000_000)).toBe(false)
  })
})
