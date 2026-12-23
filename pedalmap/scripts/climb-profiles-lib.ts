/**
 * S15 · Utilidades (puras, testeadas) para precalcular y validar los perfiles de los puertos.
 */
import { createHash } from 'node:crypto'
import type { Climb, ClimbProfileFile } from '../src/content/climbs'
import { haversineMeters } from '../src/lib/stats'

/** Tolerancias frente a las cifras de referencia del catálogo. */
export const TOLERANCE = {
  lengthRatio: 0.3,
  gainRatio: 0.3,
  topMeters: 90,
  /** El trazado tiene que acabar cerca de la cima del catálogo. */
  endMeters: 400,
}

export const GAIN_HYSTERESIS_METERS = 10

/** Huella del catálogo: si no cambia, los perfiles en caché siguen valiendo. */
export function catalogHash(climbs: readonly Climb[]): string {
  const data = climbs.map((x) => [x.slug, x.start.lat, x.start.lng, x.top.lat, x.top.lng, x.via ?? []])
  return createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 16)
}

export function brouterUrl(climb: Climb, profile = 'fastbike'): string {
  const pts = [climb.start, ...(climb.via ?? []), climb.top].map((x) => `${x.lng},${x.lat}`).join('|')
  return `https://brouter.de/brouter?lonlats=${pts}&profile=${profile}&alternativeidx=0&format=geojson`
}

/** GeoJSON de BRouter ([lng, lat, ele]) → perfil cada ~100 m. */
export function buildClimbProfile(
  coords: number[][],
  climb: Climb,
  meta: { source: string; generatedAt: string },
): ClimbProfileFile & { end: { lat: number; lng: number } } {
  const points = coords.filter((x) => Array.isArray(x) && x.length >= 3 && x.every((v) => Number.isFinite(v)))
  if (points.length < 10) throw new Error('trazado vacío o sin elevación')

  const profile: Array<[number, number]> = []
  let distance = 0
  let nextAt = 0
  for (let i = 0; i < points.length; i += 1) {
    if (i > 0) {
      distance += haversineMeters(
        { lat: points[i - 1][1], lng: points[i - 1][0] },
        { lat: points[i][1], lng: points[i][0] },
      )
    }
    if (distance >= nextAt || i === points.length - 1) {
      profile.push([Math.round(distance), Math.round(points[i][2])])
      nextAt = distance + 100
    }
  }

  // Desnivel con histéresis: el modelo de elevación (SRTM) mete dientes de sierra que inflan la suma.
  let gain = 0
  let top = -Infinity
  let low = profile[0][1]
  let high = profile[0][1]
  for (const [, ele] of profile) {
    top = Math.max(top, ele)
    if (ele > high) high = ele
    if (high - ele >= GAIN_HYSTERESIS_METERS) {
      gain += high - low
      low = ele
      high = ele
    } else if (ele < low) {
      low = ele
      high = ele
    }
  }
  gain += high - low
  const last = points[points.length - 1]
  return {
    slug: climb.slug,
    generatedAt: meta.generatedAt,
    source: meta.source,
    distanceMeters: Math.round(distance),
    gainMeters: Math.round(gain),
    topElevationMeters: Math.round(top),
    profile,
    end: { lat: last[1], lng: last[0] },
  }
}

/** Devuelve los motivos por los que el perfil no cuadra con el catálogo (vacío = válido). */
export function verifyClimbProfile(
  file: Pick<ClimbProfileFile, 'distanceMeters' | 'gainMeters' | 'topElevationMeters'> & {
    end?: { lat: number; lng: number }
  },
  climb: Climb,
): string[] {
  const errors: string[] = []
  const km = file.distanceMeters / 1000
  if (Math.abs(km - climb.lengthKm) > climb.lengthKm * TOLERANCE.lengthRatio) {
    errors.push(`longitud ${km.toFixed(1)} km frente a ${climb.lengthKm} km`)
  }
  if (Math.abs(file.gainMeters - climb.gainM) > climb.gainM * TOLERANCE.gainRatio) {
    errors.push(`desnivel ${file.gainMeters} m frente a ${climb.gainM} m`)
  }
  if (Math.abs(file.topElevationMeters - climb.topM) > TOLERANCE.topMeters) {
    errors.push(`cota máxima ${file.topElevationMeters} m frente a ${climb.topM} m`)
  }
  if (file.end) {
    const d = haversineMeters(file.end, climb.top)
    if (d > TOLERANCE.endMeters) errors.push(`el trazado acaba a ${Math.round(d)} m de la cima`)
  }
  return errors
}

/** Búsqueda en Nominatim (OSM) acotada a una caja alrededor de un punto (solo verificación en CI). */
export function nominatimUrl(query: string, near: { lat: number; lng: number }, boxDeg = 0.15): string {
  const viewbox = [near.lng - boxDeg, near.lat + boxDeg, near.lng + boxDeg, near.lat - boxDeg].map((v) => v.toFixed(4)).join(',')
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    countrycodes: 'es',
    limit: '5',
    extratags: '1',
    viewbox,
    bounded: '1',
  })
  return `https://nominatim.openstreetmap.org/search?${params.toString()}`
}

export type NominatimHit = {
  lat: string
  lon: string
  name?: string
  display_name?: string
  category?: string
  type?: string
  extratags?: Record<string, string> | null
}

/** El resultado más cercano al punto del catálogo, con su distancia. */
export function nearestHit(
  near: { lat: number; lng: number },
  hits: NominatimHit[],
): (NominatimHit & { latN: number; lngN: number; distanceMeters: number }) | null {
  const ranked = hits
    .map((h) => ({ ...h, latN: Number(h.lat), lngN: Number(h.lon) }))
    .filter((h) => Number.isFinite(h.latN) && Number.isFinite(h.lngN))
    .map((h) => ({ ...h, distanceMeters: Math.round(haversineMeters({ lat: h.latN, lng: h.lngN }, near)) }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
  return ranked[0] ?? null
}
