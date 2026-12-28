/**
 * S13 · Rutas públicas indexables.
 *
 * En cada build se leen de Firestore (REST, sin credenciales: las reglas de S04 solo
 * dejan listar rutas con `isPublic == true`) los datos mínimos de las rutas públicas
 * con enlace compartido, y con ellos se prerenderiza `/route/:slug` (título, meta,
 * JSON-LD) y se añade al sitemap. Nunca se publican coordenadas ni el autor: solo
 * título (sin «Estoy aquí»), tipo de bici, distancia y desnivel estimado.
 */
import { displayRouteTitle } from '@/lib/approximatePlace'
import { breadcrumbJsonLd, webPageJsonLd } from '@/lib/jsonLd'
import { SITE_ORIGIN } from '@/lib/site'
import type { BikeType } from '@/domain/types'

export const PUBLIC_ROUTES_MAX = 500
/** Una ruta de menos de 1 km no aporta nada a un buscador (pruebas, rutas vacías). */
export const PUBLIC_ROUTE_MIN_METERS = 1000

const SLUG_RE = /^[A-Za-z0-9_-]{3,80}$/
const BIKE_TYPES: readonly BikeType[] = ['road', 'mtb', 'gravel', 'urban', 'ebike']

const BIKE_LABEL: Record<BikeType, string> = {
  road: 'bici de carretera',
  mtb: 'MTB',
  gravel: 'gravel',
  urban: 'bici urbana',
  ebike: 'e-bike',
}

export type PublicRouteSeo = {
  slug: string
  title: string
  bikeType: BikeType | null
  routeType: string | null
  distanceMeters: number
  elevationGainMeters: number
  /** AAAA-MM-DD o null. */
  updatedAt: string | null
  /**
   * S16 · Provincia (slug de `PROVINCES`) del punto de salida, calculada en el build con los
   * límites del IGN. Las coordenadas nunca salen del build: solo este slug.
   */
  provinceSlug?: string | null
}

/** Localiza la provincia de un punto (lon, lat); null si está fuera de España. */
export type ProvinceLocator = (lon: number, lat: number) => string | null

/** Valor de un campo del formato REST de Firestore. */
type RestValue = {
  stringValue?: string
  booleanValue?: boolean
  integerValue?: string
  doubleValue?: number
  timestampValue?: string
  nullValue?: null
  mapValue?: { fields?: Record<string, RestValue> }
  arrayValue?: { values?: RestValue[] }
}

export type RestDocument = { name?: string; fields?: Record<string, RestValue> }

function num(v: RestValue | undefined): number | null {
  if (!v) return null
  if (typeof v.doubleValue === 'number') return v.doubleValue
  if (typeof v.integerValue === 'string') {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function str(v: RestValue | undefined): string | null {
  return typeof v?.stringValue === 'string' ? v.stringValue : null
}

function day(v: RestValue | undefined): string | null {
  const raw = v?.timestampValue ?? v?.stringValue
  if (!raw) return null
  const t = Date.parse(raw)
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null
}

/** Normaliza un documento REST; devuelve null si no se debe indexar. */
export function publicRouteFromRestDoc(doc: RestDocument): PublicRouteSeo | null {
  const f = doc.fields ?? {}
  if (f.isPublic && f.isPublic.booleanValue !== true) return null
  const slug = str(f.shareSlug)
  if (!slug || !SLUG_RE.test(slug)) return null
  const stats = f.stats?.mapValue?.fields ?? {}
  const distanceMeters = num(stats.distanceMeters)
  if (distanceMeters == null || distanceMeters < PUBLIC_ROUTE_MIN_METERS) return null
  const elevation = num(stats.elevationGainMeters)
  const bike = str(f.bikeType)
  const title = displayRouteTitle(str(f.title)).replace(/\s+/g, ' ').trim().slice(0, 90)
  return {
    slug,
    title,
    bikeType: bike && (BIKE_TYPES as readonly string[]).includes(bike) ? (bike as BikeType) : null,
    routeType: str(f.type),
    distanceMeters,
    elevationGainMeters: elevation != null && elevation > 0 ? elevation : 0,
    updatedAt: day(f.updatedAt) ?? day(f.createdAt),
  }
}

/** Punto de salida (waypoint `start`, o el de menor `order`) de un documento REST. */
export function startPointFromRestDoc(doc: RestDocument): { lat: number; lon: number } | null {
  const values = doc.fields?.waypoints?.arrayValue?.values
  if (!Array.isArray(values) || values.length === 0) return null
  let best: { lat: number; lon: number; rank: number } | null = null
  for (const v of values) {
    const f = v.mapValue?.fields ?? {}
    const pos = f.position?.mapValue?.fields ?? {}
    const lat = num(pos.lat)
    const lon = num(pos.lng)
    if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue
    const rank = str(f.kind) === 'start' ? -1 : (num(f.order) ?? Number.MAX_SAFE_INTEGER)
    if (!best || rank < best.rank) best = { lat, lon, rank }
  }
  return best ? { lat: best.lat, lon: best.lon } : null
}

/**
 * Respuesta de `documents:runQuery` → rutas indexables, sin duplicados, recientes primero.
 * Con `locate`, cada ruta lleva la provincia de su salida (S16); las coordenadas se descartan.
 */
export function publicRoutesFromRunQuery(rows: unknown, locate?: ProvinceLocator): PublicRouteSeo[] {
  if (!Array.isArray(rows)) return []
  const seen = new Set<string>()
  const out: PublicRouteSeo[] = []
  for (const row of rows) {
    const doc = (row as { document?: RestDocument } | null)?.document
    if (!doc) continue
    const route = publicRouteFromRestDoc(doc)
    if (!route || seen.has(route.slug)) continue
    seen.add(route.slug)
    if (locate) {
      const start = startPointFromRestDoc(doc)
      route.provinceSlug = start ? locate(start.lon, start.lat) : null
    }
    out.push(route)
  }
  out.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  return out.slice(0, PUBLIC_ROUTES_MAX)
}

/** Cuerpo de `runQuery`: solo rutas públicas y solo los campos necesarios (sin geometría). */
export function publicRoutesRunQueryBody(limit = PUBLIC_ROUTES_MAX * 2) {
  return {
    structuredQuery: {
      from: [{ collectionId: 'routes' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'isPublic' },
          op: 'EQUAL',
          value: { booleanValue: true },
        },
      },
      select: {
        // `waypoints` solo para situar la salida en su provincia (S16); nunca se publica.
        fields: ['title', 'shareSlug', 'bikeType', 'type', 'stats', 'isPublic', 'updatedAt', 'createdAt', 'waypoints'].map(
          (fieldPath) => ({ fieldPath }),
        ),
      },
      limit,
    },
  }
}

function km(meters: number): string {
  return `${(meters / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`
}

function metres(meters: number): string {
  return `${Math.round(meters).toLocaleString('es-ES')} m`
}

function loopLabel(routeType: string | null): string | null {
  if (routeType === 'circular') return 'circular'
  if (routeType === 'out_and_back') return 'de ida y vuelta'
  return null
}

export function publicRoutePath(slug: string): string {
  return `/route/${slug}`
}

export type PublicRoutePage = {
  path: string
  title: string
  description: string
  heading: string
  paragraphs: string[]
  jsonLd: object[]
}

export function publicRoutePage(route: PublicRouteSeo): PublicRoutePage {
  const path = publicRoutePath(route.slug)
  const bike = route.bikeType ? BIKE_LABEL[route.bikeType] : null
  const loop = loopLabel(route.routeType)
  const facts = `${km(route.distanceMeters)}${
    route.elevationGainMeters > 0 ? ` y ≈ ${metres(route.elevationGainMeters)} de desnivel positivo estimado` : ''
  }`
  const kind = ['Ruta', loop, bike ? `en ${bike}` : null].filter(Boolean).join(' ')
  const description = `${route.title}: ${kind.toLowerCase()} de ${facts}. Ábrela en PedalMap, cópiala a tu planificador y exporta el GPX.`
  const title = `${route.title} · ${km(route.distanceMeters)}${bike ? ` en ${bike}` : ''} | PedalMap`
  return {
    path,
    title,
    description,
    heading: route.title,
    paragraphs: [
      `${kind} de ${facts}, compartida por la comunidad de PedalMap.`,
      'La distancia y el desnivel salen del mapa y del modelo de elevación: son una estimación, no una medición. Revisa el recorrido y el estado de las vías antes de salir.',
      'Ábrela para ver el mapa y el perfil de elevación, guárdala en tus rutas o expórtala en GPX a tu Garmin, Wahoo o móvil.',
    ],
    jsonLd: [
      webPageJsonLd({ path, name: route.title, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Explorar', path: '/explorar' },
        { name: route.title, path },
      ]),
    ],
  }
}

export type SitemapEntry = { loc: string; changefreq: string; priority: string; lastmod?: string }

export function publicRouteSitemapEntries(routes: PublicRouteSeo[]): SitemapEntry[] {
  return routes.map((r) => ({
    loc: `${SITE_ORIGIN}${publicRoutePath(r.slug)}`,
    changefreq: 'monthly',
    priority: '0.6',
    ...(r.updatedAt ? { lastmod: r.updatedAt } : {}),
  }))
}
