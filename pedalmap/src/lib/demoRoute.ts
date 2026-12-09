import type { ElevationPoint, LatLng, RouteDraft } from '@/domain/types'
import { buildStatsFromProfile, haversineMeters } from '@/lib/stats'
import { t } from '@/i18n/i18n'

/**
 * S05 · Planner de demostración sin cuenta.
 *
 * La ruta de ejemplo se calcula UNA vez al compilar (scripts/build-demo-route.ts, BRouter
 * público y gratuito, datos © OpenStreetMap) y se sirve como fichero estático
 * `/data/demo-route.json`. En el navegador no se llama a ningún proveedor de routing: 0 €.
 */

export const DEMO_ROUTE_URL = '/data/demo-route.json'

export interface DemoPlace {
  name: string
  lat: number
  lng: number
}

export const DEMO_START: DemoPlace = { name: 'Cercedilla', lat: 40.7408, lng: -4.0578 }
export const DEMO_END: DemoPlace = { name: 'Puerto de Navacerrada', lat: 40.7857, lng: -4.0053 }

/** Formato del JSON estático (compacto: geometría [lng, lat] y perfil cada ~100 m). */
export interface DemoRouteFile {
  generatedAt: string
  source: string
  start: DemoPlace
  end: DemoPlace
  geometry: { type: 'LineString'; coordinates: [number, number][] }
  elevationProfile: ElevationPoint[]
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits

/**
 * Convierte la respuesta GeoJSON de BRouter ([lng, lat, ele]) al fichero de la demo.
 * Solo se usa al compilar; se exporta para poder testearla.
 */
export function buildDemoRouteFile(
  coords: number[][],
  options: { start: DemoPlace; end: DemoPlace; source: string; generatedAt: string },
): DemoRouteFile {
  const points = coords.filter(
    (c) => Array.isArray(c) && c.length >= 3 && c.every((v) => Number.isFinite(v)),
  )
  if (points.length < 10) throw new Error('Geometría de la ruta de demo vacía o sin elevación')

  const geometry: [number, number][] = []
  for (const c of points) {
    const p: [number, number] = [round(c[0], 5), round(c[1], 5)]
    const last = geometry[geometry.length - 1]
    if (!last || last[0] !== p[0] || last[1] !== p[1]) geometry.push(p)
  }

  const elevationProfile: ElevationPoint[] = []
  let distance = 0
  let nextAt = 0
  for (let i = 0; i < points.length; i += 1) {
    const here: LatLng = { lat: points[i][1], lng: points[i][0] }
    if (i > 0) distance += haversineMeters({ lat: points[i - 1][1], lng: points[i - 1][0] }, here)
    if (distance >= nextAt || i === points.length - 1) {
      elevationProfile.push({
        distanceMeters: Math.round(distance),
        elevationMeters: Math.round(points[i][2]),
        position: { lat: round(here.lat, 5), lng: round(here.lng, 5) },
      })
      nextAt = distance + 100
    }
  }

  return {
    generatedAt: options.generatedAt,
    source: options.source,
    start: options.start,
    end: options.end,
    geometry: { type: 'LineString', coordinates: geometry },
    elevationProfile,
  }
}

function isPlace(value: unknown): value is DemoPlace {
  const v = value as DemoPlace | null
  return (
    !!v &&
    typeof v.name === 'string' &&
    Number.isFinite(v.lat) &&
    Number.isFinite(v.lng)
  )
}

/** Valida el JSON y lo convierte en un RouteDraft de solo lectura. Devuelve null si no es válido. */
export function demoRouteToDraft(raw: unknown): RouteDraft | null {
  const file = raw as Partial<DemoRouteFile> | null
  if (!file || !isPlace(file.start) || !isPlace(file.end)) return null
  const coords = file.geometry?.coordinates
  if (!Array.isArray(coords) || coords.length < 2) return null
  if (!coords.every((c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]))) {
    return null
  }
  const profile = Array.isArray(file.elevationProfile)
    ? file.elevationProfile.filter(
        (p) => Number.isFinite(p?.distanceMeters) && Number.isFinite(p?.elevationMeters),
      )
    : []
  if (profile.length < 2) return null

  const distanceMeters = profile[profile.length - 1].distanceMeters
  const stats = buildStatsFromProfile(distanceMeters, profile, 'road')

  return {
    title: t('routeTitle.demo', { from: file.start.name, to: file.end.name }),
    description: 'Ruta precalculada para probar PedalMap sin cuenta.',
    type: 'a_to_b',
    bikeType: 'road',
    preferences: [],
    waypoints: [
      { id: 'demo-start', name: file.start.name, position: { lat: file.start.lat, lng: file.start.lng }, order: 0, kind: 'start' },
      { id: 'demo-end', name: file.end.name, position: { lat: file.end.lat, lng: file.end.lng }, order: 1, kind: 'end' },
    ],
    geometry: { type: 'LineString', coordinates: coords },
    elevationProfile: profile,
    stats,
  }
}

/** Descarga la ruta estática. Nunca lanza: sin fichero, la demo se muestra sin mapa. */
export async function loadDemoRoute(fetchImpl: typeof fetch = fetch): Promise<RouteDraft | null> {
  try {
    const res = await fetchImpl(DEMO_ROUTE_URL)
    if (!res.ok) return null
    return demoRouteToDraft(await res.json())
  } catch {
    return null
  }
}
