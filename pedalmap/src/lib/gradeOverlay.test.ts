import { describe, expect, it } from 'vitest'
import { buildGradeOverlay, gradeColor } from './gradeOverlay'

const pt = (d: number, e: number) => ({
  distanceMeters: d,
  elevationMeters: e,
  position: { lat: 40 + d / 1e5, lng: -3 },
})

describe('gradeOverlay', () => {
  it('colors by absolute grade', () => {
    expect(gradeColor(1)).toBe('#2f9e44')
    expect(gradeColor(-7)).toBe('#f08c00')
    expect(gradeColor(15)).toBe('#7a0f1f')
  })
  it('builds segments with the right grade', () => {
    const fc = buildGradeOverlay([pt(0, 100), pt(100, 105), pt(200, 110), pt(300, 140)])!
    expect(fc.features.length).toBeGreaterThan(0)
    expect(fc.features[0].properties!.grade).toBeCloseTo(5, 0)
  })
  it('returns null when there is not enough data', () => {
    expect(buildGradeOverlay([pt(0, 1)])).toBeNull()
    expect(buildGradeOverlay(undefined)).toBeNull()
  })
})
