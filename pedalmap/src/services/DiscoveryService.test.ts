import { describe, expect, it } from 'vitest'
import { compassLabel, guidePoints, MAX_GUIDE_POINTS, networkLabel, READY_LOOP_KM } from '@/services/DiscoveryService'
import { cellsForBounds } from '@/lib/mapOverlays'

const line = (km: number) =>
  // ~1 km por punto hacia el este en el ecuador
  Array.from({ length: km + 1 }, (_, i) => ({ lat: 0, lng: i * 0.008993 }))

describe('DiscoveryService helpers', () => {
  it('spreads at most MAX_GUIDE_POINTS points along a short route', () => {
    const pts = guidePoints(line(20), null)
    expect(pts.length).toBeLessThanOrEqual(MAX_GUIDE_POINTS)
    expect(pts[0]).toEqual({ lat: 0, lng: 0 })
    expect(pts.at(-1)!.lng).toBeCloseTo(20 * 0.008993, 3)
  })

  it('takes a ~60 km section near the rider on long routes', () => {
    const long = line(300)
    const near = { lat: 0.01, lng: 100 * 0.008993 }
    const pts = guidePoints(long, near)
    const spanKm = (pts.at(-1)!.lng - pts[0].lng) / 0.008993
    expect(pts[0].lng).toBeCloseTo(100 * 0.008993, 2)
    expect(spanKm).toBeGreaterThan(55)
    expect(spanKm).toBeLessThan(62)
  })

  it('labels compass, networks and loop presets', () => {
    expect(compassLabel(0)).toBe('N')
    expect(compassLabel(315)).toBe('NO')
    expect(compassLabel(-90)).toBe('O')
    expect(networkLabel('icn', 'bicycle')).toBe('Internacional')
    expect(networkLabel(null, 'mtb')).toBe('Ruta BTT')
    expect(READY_LOOP_KM.mtb[0]).toBeLessThan(READY_LOOP_KM.road[0])
  })

  it('splits the viewport into map cells, refusing huge areas', () => {
    expect(cellsForBounds(40.3, -3.8, 40.6, -3.5)).toHaveLength(6)
    expect(cellsForBounds(36, -9, 43, 3)).toEqual([])
  })
})
