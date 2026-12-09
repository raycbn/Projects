import type { BikeType, ElevationPoint, RouteStats } from '@/domain/types'
import { scoreLabel } from '@/lib/bikeSurfaceProfile'
import { APP_LOCALE } from '@/lib/locale'

/** Grade above which a ramp starts to matter, by bike. */
const STEEP_GRADE: Record<BikeType, number> = {
  road: 10,
  urban: 8,
  ebike: 14,
  gravel: 14,
  mtb: 20,
}

const WINDOW_M = 200

/**
 * Distance (m) of the route whose grade, measured over ~200 m windows to
 * ignore DEM noise, is at or above `minGradePercent`.
 */
export function steepDistanceMeters(profile: ElevationPoint[], minGradePercent: number): number {
  const pts = profile.filter(
    (p) => Number.isFinite(p.elevationMeters) && Number.isFinite(p.distanceMeters),
  )
  if (pts.length < 2) return 0
  let steep = 0
  let j = 0
  for (let i = 0; i < pts.length - 1; i += 1) {
    while (j < pts.length - 1 && pts[j].distanceMeters - pts[i].distanceMeters < WINDOW_M) j += 1
    const run = pts[j].distanceMeters - pts[i].distanceMeters
    if (run < WINDOW_M * 0.5) break
    const grade = ((pts[j].elevationMeters - pts[i].elevationMeters) / run) * 100
    if (grade >= minGradePercent) steep += pts[i + 1].distanceMeters - pts[i].distanceMeters
  }
  return steep
}

/**
 * Lower the suitability when a route has long ramps that are hard for the
 * chosen bike (e.g. >10 % for road, >20 % for MTB, where you'd end up pushing).
 * Max penalty 15 points; adds a note with the steep distance.
 */
export function applySteepnessToStats(
  stats: RouteStats,
  profile: ElevationPoint[],
  bikeType: BikeType,
): RouteStats {
  const suitability = stats.surfaceStats?.suitability
  if (!suitability || !stats.distanceMeters) return stats
  const limit = STEEP_GRADE[bikeType] ?? 12
  const steepM = steepDistanceMeters(profile, limit)
  const share = (steepM / stats.distanceMeters) * 100
  if (steepM < 300 || share < 2) return stats
  const penalty = Math.min(15, Math.round(share * 1.5))
  const score = Math.max(0, suitability.score - penalty)
  const km = (steepM / 1000).toLocaleString(APP_LOCALE, { maximumFractionDigits: 1 })
  const note =
    bikeType === 'mtb'
      ? `${km} km con rampas de más del ${limit} %: puede tocar empujar.`
      : `${km} km con rampas de más del ${limit} %.`
  return {
    ...stats,
    surfaceStats: {
      ...stats.surfaceStats!,
      suitability: { ...suitability, score, label: scoreLabel(score), notes: [...suitability.notes, note] },
    },
  }
}
