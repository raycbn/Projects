import { describe, expect, it } from 'vitest'
import { exportRouteToGpx, parseGpx } from '@/lib/gpx'

const sample = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>Demo GPX</name></metadata>
  <trk>
    <name>Demo GPX</name>
    <trkseg>
      <trkpt lat="40.4168" lon="-3.7038"><ele>650</ele><time>2024-01-01T10:00:00Z</time></trkpt>
      <trkpt lat="40.42" lon="-3.71"><ele>700</ele></trkpt>
      <trkpt lat="40.43" lon="-3.72"><ele>680</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`

describe('gpx', () => {
  it('parses track points, elevation and timestamps', () => {
    const imported = parseGpx(sample)
    expect(imported.name).toBe('Demo GPX')
    expect(imported.points).toHaveLength(3)
    expect(imported.points[0].elevationMeters).toBe(650)
    expect(imported.points[0].time).toBe('2024-01-01T10:00:00Z')
    expect(imported.geometry.coordinates).toHaveLength(3)
    expect(imported.distanceMeters).toBeGreaterThan(0)
  })

  it('exports a valid GPX string', () => {
    const imported = parseGpx(sample)
    const xml = exportRouteToGpx({
      title: imported.name,
      geometry: imported.geometry,
      elevationProfile: imported.elevationProfile,
    })
    expect(xml).toContain('<gpx')
    expect(xml).toContain('<trkpt')
    expect(xml).toContain('lat="40.4168"')
  })

  it('exports real maneuver positions as route points without duplicating the track on import', () => {
    const coordinates: [number, number][] = [
      [-3.7038, 40.4168],
      [-3.7028, 40.4178],
      [-3.7018, 40.4188],
    ]
    const xml = exportRouteToGpx({
      title: 'Ruta de prueba',
      geometry: { type: 'LineString', coordinates },
      elevationProfile: [
        { distanceMeters: 0, elevationMeters: 650 },
        { distanceMeters: 200, elevationMeters: 660 },
      ],
      maneuvers: [
        {
          instruction: 'Gira a la derecha en Calle <Mayor>',
          position: { lat: 40.4178, lng: -3.7028 },
          distanceMeters: 140,
          type: 9,
        },
        {
          instruction: 'Precaución: cruce',
          position: { lat: 40.4178, lng: -3.7028 },
          distanceMeters: 145,
          type: 9,
        },
        {
          instruction: 'Continúa recto',
          position: { lat: 40.4188, lng: -3.7018 },
          distanceMeters: 280,
          type: 8,
        },
      ],
    })

    expect(xml.match(/<rtept /g)).toHaveLength(3)
    expect(xml.indexOf('<rte>')).toBeLessThan(xml.indexOf('<trk>'))
    const sharedTurnPoint = xml
      .split('<rtept lat="40.4178" lon="-3.7028">')[1]
      ?.split('</rtept>')[0] ?? ''
    expect(sharedTurnPoint.match(/<name>/g)).toHaveLength(1)
    expect(sharedTurnPoint).toContain('Precaución: cruce')
    expect(xml).toContain('Gira a la derecha en Calle &lt;Mayor&gt;')
    expect(xml).toContain('lat="40.4178" lon="-3.7028"')

    const imported = parseGpx(xml)
    expect(imported.points).toHaveLength(3)
    expect(imported.geometry.coordinates).toEqual(coordinates)
  })

  it('rejects invalid GPX', () => {
    expect(() => parseGpx('<not-gpx>')).toThrow()
  })

  it('interpolates elevation by distance when the profile is sparser than the geometry', () => {
    // Simulates a routed draft: dense polyline (Valhalla shape) vs a coarse
    // elevation profile sampled every ~30-40 m. Old index-pairing left most
    // trkpts near the route's tail without any <ele> at all.
    const coordinates: [number, number][] = Array.from({ length: 20 }, (_, i) => [
      -3.7 + i * 0.0005,
      40.4 + i * 0.0005,
    ])
    const elevationProfile = [
      { distanceMeters: 0, elevationMeters: 600 },
      { distanceMeters: 500, elevationMeters: 650 },
      { distanceMeters: 1000, elevationMeters: 700 },
    ]
    const xml = exportRouteToGpx({
      title: 'Ruta densa',
      geometry: { type: 'LineString', coordinates },
      elevationProfile,
    })
    const eleMatches = [...xml.matchAll(/<ele>([\d.]+)<\/ele>/g)]
    // Every trkpt gets an elevation — none silently dropped past profile[2].
    expect(eleMatches).toHaveLength(coordinates.length)
    const first = Number(eleMatches[0][1])
    const last = Number(eleMatches[eleMatches.length - 1][1])
    expect(first).toBeCloseTo(600, 0)
    expect(last).toBeGreaterThan(600)
    expect(last).toBeLessThanOrEqual(700)
  })
})
