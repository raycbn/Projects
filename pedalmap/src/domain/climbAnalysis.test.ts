import { describe, expect, it } from 'vitest'
import type { ElevationPoint } from '@/domain/types'
import { analyseRouteClimbs } from '@/domain/climbAnalysis'

function profileFromElevation(elevationAt: (distance: number) => number, totalMeters = 3000): ElevationPoint[] {
  const points: ElevationPoint[] = []
  for (let distance = 0; distance <= totalMeters; distance += 50) {
    points.push({
      distanceMeters: distance,
      elevationMeters: elevationAt(distance),
    })
  }
  return points
}

describe('analyseRouteClimbs', () => {
  it('detects a sustained climb and breaks it into kilometre segments', () => {
    const profile = profileFromElevation((distance) => 500 + distance * 0.06, 2300)
    const result = analyseRouteClimbs(profile)

    expect(result.profileResolution).toBe('good')
    expect(result.climbs).toHaveLength(1)
    expect(result.climbs[0].gainMeters).toBeGreaterThanOrEqual(130)
    expect(result.climbs[0].averageGradePercent).toBeGreaterThanOrEqual(5.5)
    expect(result.climbs[0].segments).toHaveLength(3)
    expect(result.climbs[0].segments.at(-1)?.lengthMeters).toBeLessThan(1000)
    expect(result.climbs[0].band).toBe('hard')
  })

  it('does not report a flat route as a climb', () => {
    const result = analyseRouteClimbs(profileFromElevation(() => 650))
    expect(result.climbs).toHaveLength(0)
  })

  it('ignores short ramps that do not meet the minimum climb length', () => {
    const profile = profileFromElevation((distance) => {
      if (distance <= 1000) return 500
      if (distance <= 1300) return 500 + (distance - 1000) * 0.1
      return 530
    }, 3000)
    const result = analyseRouteClimbs(profile)
    expect(result.climbs).toHaveLength(0)
  })

  it('does not claim precision when the elevation profile is too sparse', () => {
    const profile: ElevationPoint[] = [
      { distanceMeters: 0, elevationMeters: 500 },
      { distanceMeters: 500, elevationMeters: 520 },
      { distanceMeters: 1000, elevationMeters: 540 },
      { distanceMeters: 1500, elevationMeters: 560 },
      { distanceMeters: 2000, elevationMeters: 580 },
    ]
    const result = analyseRouteClimbs(profile)
    expect(result.profileResolution).toBe('coarse')
    expect(result.climbs).toHaveLength(0)
  })

  it('keeps separate climbs separated by a sufficiently long flat section', () => {
    const profile = profileFromElevation((distance) => {
      if (distance < 1000) return 400 + distance * 0.06
      if (distance < 1700) return 460
      if (distance < 2700) return 460 + (distance - 1700) * 0.05
      return 510
    }, 4000)
    const result = analyseRouteClimbs(profile)
    expect(result.climbs.length).toBeGreaterThanOrEqual(2)
  })
})
