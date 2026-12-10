import { describe, expect, it } from 'vitest'
import { tilesForGeometry } from './offlineMap'

describe('offlineMap', () => {
  it('cubre la ruta con margen y crece con el zoom', () => {
    const g = { type: 'LineString' as const, coordinates: [[-4.05, 40.74], [-3.96, 40.82]] as [number, number][] }
    const z10 = tilesForGeometry(g, 10, 10)
    const z14 = tilesForGeometry(g, 14, 14)
    expect(z10.length).toBeGreaterThan(0)
    expect(z14.length).toBeGreaterThan(z10.length * 20)
    expect(z14.length).toBeLessThan(1000)
  })
})
