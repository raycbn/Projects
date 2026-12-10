import { describe, expect, it } from 'vitest'
import type { RouteGeometry } from '@/domain/types'
import { buildSlopeOverlay, slopeClass } from './slopeOverlay'

// Línea recta hacia el norte de ~22 km (0,002° ≈ 222 m por punto).
const coords = Array.from({ length: 101 }, (_, i) => [-3.7, 40.4 + i * 0.002] as [number, number])
const geometry: RouteGeometry = { type: 'LineString', coordinates: coords }
// Llano 10 km, luego sube al 8 % hasta el final.
const profile = Array.from({ length: 221 }, (_, i) => {
  const d = i * 100
  return { distanceMeters: d, elevationMeters: d <= 10000 ? 600 : 600 + (d - 10000) * 0.08 }
})

describe('slopeOverlay', () => {
  it('clasifica la pendiente', () => {
    expect([slopeClass(1), slopeClass(4), slopeClass(7), slopeClass(12), slopeClass(-8)]).toEqual([0, 1, 2, 3, 0])
  })

  it('colorea llano y subida, y pone marcas de km', () => {
    const o = buildSlopeOverlay(geometry, profile)!
    const cls = o.segments.features.map((f) => f.properties.c)
    expect(cls[0]).toBe(0)
    expect(cls[cls.length - 2]).toBe(2)
    expect(o.kms.features.map((f) => f.properties.label)).toEqual(['2', '4', '6', '8', '10', '12', '14', '16', '18', '20'])
  })

  it('sin perfil no hay capa', () => {
    expect(buildSlopeOverlay(geometry, [])).toBeNull()
  })
})
