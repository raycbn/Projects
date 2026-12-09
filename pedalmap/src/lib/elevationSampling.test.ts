import { describe, expect, it } from 'vitest'
import { analyseRouteClimbs } from '@/domain/climbAnalysis'
import { slimDraftKeepOptions } from '@/lib/slimRouteDraft'
import type { RouteDraft } from '@/domain/types'
import { downsampleElevation } from '@/lib/elevationSampling'

function profile(km: number, stepM: number) {
  const out = []
  for (let d = 0; d <= km * 1000; d += stepM) {
    // 8 km climb at 6 % in the middle of the route
    const climb = Math.min(8000, Math.max(0, d - 20000))
    out.push({ distanceMeters: d, elevationMeters: 300 + climb * 0.06 })
  }
  return out
}

describe('muestreo de elevación', () => {
  it('conserva primero y último y no supera el máximo', () => {
    const p = profile(10, 10)
    const out = downsampleElevation(p, 50)
    expect(out).toHaveLength(50)
    expect(out[0]).toBe(p[0])
    expect(out.at(-1)).toBe(p.at(-1))
  })

  it('las subidas siguen detectándose tras guardar una ruta circular de 120 km (40 m)', () => {
    const elevationProfile = profile(120, 40)
    const draft = {
      elevationProfile,
      routeOptions: [{ id: 'a', elevationProfile, geometry: { type: 'LineString', coordinates: [] } }],
      selectedOptionId: 'a',
    } as unknown as RouteDraft
    const slim = slimDraftKeepOptions(draft)
    expect(analyseRouteClimbs(slim.elevationProfile).profileResolution).toBe('good')
    expect(analyseRouteClimbs(slim.elevationProfile).climbs.length).toBeGreaterThan(0)
    expect(analyseRouteClimbs(slim.routeOptions![0].elevationProfile).profileResolution).toBe('good')
  })
})
