/**
 * Evenly keep at most `maxPoints` elevation samples (first and last always kept).
 *
 * Climb detection needs ≤150 m between samples, so storage caps are sized for
 * long routes: 2 500 points keep a 300 km route at 120 m; 1 200 points keep a
 * 150 km route option at 125 m. Never thin by a fixed «every Nth point»: a 40 m
 * profile halved twice (160 m) silently loses every climb.
 */
export const ELEVATION_MAX_POINTS = 2500
export const ELEVATION_OPTION_MAX_POINTS = 1200

export function downsampleElevation<T>(points: T[], maxPoints: number): T[] {
  if (points.length <= maxPoints || maxPoints < 2) return points
  const out: T[] = []
  const step = (points.length - 1) / (maxPoints - 1)
  for (let i = 0; i < maxPoints; i += 1) {
    const idx = Math.min(points.length - 1, Math.round(i * step))
    out.push(points[idx]!)
  }
  return out
}
