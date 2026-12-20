import type { Feature, FeatureCollection, LineString } from 'geojson'
import type { ElevationPoint } from '@/domain/types'

/** Grade bands (percent). Colors read from easy (green) to very steep (dark red). */
export const GRADE_BANDS: Array<{ max: number; color: string; label: string }> = [
  { max: 3, color: '#2f9e44', label: '0–3 %' },
  { max: 6, color: '#f2c200', label: '3–6 %' },
  { max: 9, color: '#f08c00', label: '6–9 %' },
  { max: 12, color: '#e03131', label: '9–12 %' },
  { max: Infinity, color: '#7a0f1f', label: '> 12 %' },
]

export function gradeColor(gradePercent: number): string {
  const g = Math.abs(gradePercent)
  return (GRADE_BANDS.find((b) => g < b.max) ?? GRADE_BANDS[GRADE_BANDS.length - 1]).color
}

/**
 * Builds colored route segments from the elevation profile. Grades are computed
 * over windows of at least `windowMeters` so DEM noise does not paint the route
 * with false spikes. Descents are colored by steepness too (absolute grade).
 */
export function buildGradeOverlay(
  profile: ElevationPoint[] | undefined,
  windowMeters = 150,
): FeatureCollection<LineString> | null {
  const pts = (profile ?? []).filter((p) => p.position)
  if (pts.length < 3) return null
  const features: Feature<LineString>[] = []
  let start = 0
  for (let i = 1; i < pts.length; i++) {
    const dist = pts[i].distanceMeters - pts[start].distanceMeters
    const last = i === pts.length - 1
    if (dist < windowMeters && !last) continue
    if (dist <= 0) {
      start = i
      continue
    }
    const grade = ((pts[i].elevationMeters - pts[start].elevationMeters) / dist) * 100
    const coords: [number, number][] = []
    for (let k = start; k <= i; k++) {
      const p = pts[k].position!
      coords.push([p.lng, p.lat])
    }
    if (coords.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { grade: Math.round(grade * 10) / 10, color: gradeColor(grade) },
        geometry: { type: 'LineString', coordinates: coords },
      })
    }
    start = i
  }
  return features.length ? { type: 'FeatureCollection', features } : null
}
