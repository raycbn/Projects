/**
 * Ruta coloreada por pendiente (tramos de ~200 m) y marcas de kilómetro, a partir del
 * perfil de altitud real de la ruta. Clases: 0 <3 %, 1 3–6 %, 2 6–9 %, 3 >9 % (subiendo).
 */
import type { FeatureCollection, LineString, Point } from 'geojson'
import type { ElevationPoint, RouteGeometry } from '@/domain/types'

export const SLOPE_CLASS_LIMITS = [3, 6, 9]
export const SLOPE_COLORS_LIGHT = ['#2f9b6a', '#93b83a', '#d98a3a', '#c9583f']
export const SLOPE_COLORS_DARK = ['#7fc79a', '#c8e27c', '#e9b06a', '#e07a5f']

export function slopeClass(gradePct: number): 0 | 1 | 2 | 3 {
  if (gradePct < SLOPE_CLASS_LIMITS[0]) return 0
  if (gradePct < SLOPE_CLASS_LIMITS[1]) return 1
  if (gradePct < SLOPE_CLASS_LIMITS[2]) return 2
  return 3
}

function haversine(a: number[], b: number[]): number {
  const R = 6371000
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b[1] - a[1])
  const dLon = toRad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Altitud suavizada (media en ±150 m) en una distancia dada. */
function elevationAt(profile: ElevationPoint[], d: number): number {
  const lo = d - 150
  const hi = d + 150
  let sum = 0
  let n = 0
  for (const p of profile) {
    if (p.distanceMeters >= lo && p.distanceMeters <= hi) {
      sum += p.elevationMeters
      n++
    }
  }
  if (n) return sum / n
  // Sin muestras en la ventana: interpolación lineal entre vecinos.
  let prev = profile[0]
  for (const p of profile) {
    if (p.distanceMeters >= d) {
      const span = p.distanceMeters - prev.distanceMeters || 1
      return prev.elevationMeters + ((p.elevationMeters - prev.elevationMeters) * (d - prev.distanceMeters)) / span
    }
    prev = p
  }
  return prev.elevationMeters
}

export interface SlopeOverlay {
  segments: FeatureCollection<LineString, { c: number; grade: number }>
  kms: FeatureCollection<Point, { label: string }>
}

export function buildSlopeOverlay(
  geometry: RouteGeometry | null | undefined,
  profile: ElevationPoint[] | null | undefined,
  segmentMeters = 200,
): SlopeOverlay | null {
  const coords = geometry?.coordinates
  if (!coords || coords.length < 2 || !profile || profile.length < 2) return null
  const cum = [0]
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + haversine(coords[i - 1], coords[i]))
  const total = cum[cum.length - 1]
  // El perfil puede venir en otra escala de distancia: se normaliza a la longitud de la geometría.
  const pTotal = profile[profile.length - 1].distanceMeters || total
  const scale = pTotal > 0 ? total / pTotal : 1
  const scaled = scale === 1 ? profile : profile.map((p) => ({ ...p, distanceMeters: p.distanceMeters * scale }))

  const features: SlopeOverlay['segments']['features'] = []
  let start = 0
  for (let i = 1; i < coords.length; i++) {
    if (cum[i] - cum[start] >= segmentMeters || i === coords.length - 1) {
      const len = cum[i] - cum[start]
      const grade = len > 0 ? ((elevationAt(scaled, cum[i]) - elevationAt(scaled, cum[start])) / len) * 100 : 0
      features.push({
        type: 'Feature',
        properties: { c: slopeClass(grade), grade: Math.round(grade * 10) / 10 },
        geometry: { type: 'LineString', coordinates: coords.slice(start, i + 1) },
      })
      start = i
    }
  }

  const stepKm = total > 60000 ? 10 : total > 25000 ? 5 : 2
  const kms: SlopeOverlay['kms']['features'] = []
  for (let km = stepKm; km * 1000 < total - 500; km += stepKm) {
    const d = km * 1000
    const i = cum.findIndex((c) => c >= d)
    if (i <= 0) continue
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    const a = coords[i - 1]
    const b = coords[i]
    kms.push({
      type: 'Feature',
      properties: { label: String(km) },
      geometry: { type: 'Point', coordinates: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] },
    })
  }
  return { segments: { type: 'FeatureCollection', features }, kms: { type: 'FeatureCollection', features: kms } }
}
