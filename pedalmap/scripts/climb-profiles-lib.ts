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

  let gain = 0
  let top = -Infinity
  for (let i = 0; i < profile.length; i += 1) {
    top = Math.max(top, profile[i][1])
    if (i > 0 && profile[i][1] > profile[i - 1][1]) gain += profile[i][1] - profile[i - 1][1]
  }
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

/** Consulta Overpass para contrastar la cima con OSM (solo verificación en CI). */
export function overpassTopQuery(climb: Climb, radiusMeters = 5000): string {
  const { lat, lng } = climb.top
  const name = climb.osmName.replace(/"/g, '')
  const around = `(around:${radiusMeters},${lat},${lng})`
  return (
    `[out:json][timeout:25];(` +
    `node${around}["mountain_pass"="yes"]["name"~"${name}",i];` +
    `node${around}["natural"~"^(peak|saddle)$"]["name"~"${name}",i];` +
    `node${around}["tourism"~"^(viewpoint|attraction)$"]["name"~"${name}",i];` +
    `node${around}["place"]["name"~"${name}",i];` +
    `node${around}["amenity"="place_of_worship"]["name"~"${name}",i];` +
    `);out body;`
  )
}

/** Consulta Overpass para contrastar el pueblo de salida con OSM (solo verificación en CI). */
export function overpassStartQuery(climb: Climb, radiusMeters = 4000): string {
  const name = climb.start.name.split('(')[0].trim().replace(/["\\]/g, '')
  return `[out:json][timeout:25];node(around:${radiusMeters},${climb.start.lat},${climb.start.lng})["place"]["name"~"^${name}$",i];out body;`
}

export type OsmNode = { lat: number; lon: number; tags?: Record<string, string> }

const KIND_RANK = (tags: Record<string, string> = {}): number =>
  tags.mountain_pass === 'yes' ? 0 : tags.natural === 'saddle' ? 1 : tags.natural === 'peak' ? 2 : 3

/** El mejor candidato OSM para la cima: puertos antes que picos, y el más cercano. */
export function bestTopCandidate(climb: Climb, nodes: OsmNode[]): (OsmNode & { distanceMeters: number }) | null {
  const ranked = nodes
    .map((n) => ({ ...n, distanceMeters: Math.round(haversineMeters({ lat: n.lat, lng: n.lon }, climb.top)) }))
    .sort((a, b) => KIND_RANK(a.tags) - KIND_RANK(b.tags) || a.distanceMeters - b.distanceMeters)
  return ranked[0] ?? null
}
