import { describe, expect, it } from 'vitest'
import type { ElevationPoint, RouteStats } from '@/domain/types'
import { applySteepnessToStats, steepDistanceMeters } from '@/lib/steepness'

function profile(segments: Array<{ meters: number; gradePercent: number }>): ElevationPoint[] {
  const out: ElevationPoint[] = [{ distanceMeters: 0, elevationMeters: 500 }]
  for (const seg of segments) {
    for (let m = 30; m <= seg.meters; m += 30) {
      const prev = out[out.length - 1]
      out.push({ distanceMeters: prev.distanceMeters + 30, elevationMeters: prev.elevationMeters + (30 * seg.gradePercent) / 100 })
    }
  }
  return out
}

const baseStats = (distanceMeters: number): RouteStats =>
  ({
    distanceMeters,
    durationSeconds: 0,
    elevationGainMeters: 0,
    elevationLossMeters: 0,
    difficulty: 'moderate',
    surfaceStats: {
      pavedPercent: 20,
      unpavedPercent: 80,
      suitability: { score: 92, label: 'excelente', notes: [], bikeType: 'mtb' },
    },
  }) as unknown as RouteStats

describe('steepness', () => {
  it('measures only sustained steep ramps', () => {
    const p = profile([{ meters: 3000, gradePercent: 4 }, { meters: 1200, gradePercent: 22 }, { meters: 3000, gradePercent: 2 }])
    const steep = steepDistanceMeters(p, 20)
    expect(steep).toBeGreaterThan(900)
    expect(steep).toBeLessThan(1400)
    expect(steepDistanceMeters(p, 30)).toBe(0)
  })

  it('penalises MTB suitability for long >20 % ramps with a note', () => {
    const p = profile([{ meters: 3000, gradePercent: 4 }, { meters: 1500, gradePercent: 22 }, { meters: 3000, gradePercent: 2 }])
    const out = applySteepnessToStats(baseStats(7500), p, 'mtb')
    const s = out.surfaceStats!.suitability!
    expect(s.score).toBeLessThan(92)
    expect(s.score).toBeGreaterThanOrEqual(77)
    expect(s.notes.at(-1)).toMatch(/empujar/)
  })

  it('leaves gentle routes untouched', () => {
    const stats = baseStats(6000)
    const p = profile([{ meters: 6000, gradePercent: 6 }])
    expect(applySteepnessToStats(stats, p, 'road')).toBe(stats)
  })
})
