/**
 * S16 · Páginas «provincia × tipo de bici» con rutas reales de la comunidad.
 *
 * Se generan en cada build con las rutas públicas con enlace compartido (S13), situadas en
 * su provincia por el punto de salida (límites del IGN). Solo existe una página cuando hay
 * al menos `ROUTE_COLLECTION_MIN` rutas reales de ese tipo de bici en esa provincia: nada de
 * rutas inventadas ni páginas vacías. Nunca se publican coordenadas ni autor.
 *
 * El build escribe `dist/data/rutas-bici.json` (lo que lee la web) y prerenderiza
 * `/rutas-bici` y `/rutas-bici/<provincia>/<bici>`.
 */
import { breadcrumbJsonLd, webPageJsonLd } from '@/lib/jsonLd'
import { SITE_ORIGIN } from '@/lib/site'
import { PROVINCES, provinceBySlug, type Province } from '@/content/provinces'
import { publicRoutePath, type PublicRouteSeo } from '@/lib/publicRouteSeo'
import type { BikeType } from '@/domain/types'

export const ROUTE_COLLECTION_MIN = 3
/** Máximo de rutas listadas por página (las más recientes). */
export const ROUTE_COLLECTION_LIST_MAX = 30
export const ROUTE_COLLECTIONS_INDEX_PATH = '/rutas-bici'
export const ROUTE_COLLECTIONS_DATA_URL = '/data/rutas-bici.json'

export const BIKE_COLLECTION_SLUG: Record<BikeType, string> = {
  road: 'carretera',
  mtb: 'mtb',
  gravel: 'gravel',
  urban: 'urbana',
  ebike: 'ebike',
}

const BIKE_ORDER: BikeType[] = ['road', 'gravel', 'mtb', 'urban', 'ebike']

/** «Rutas de …» */
export const BIKE_COLLECTION_TITLE: Record<BikeType, string> = {
  road: 'bici de carretera',
  mtb: 'MTB',
  gravel: 'gravel',
  urban: 'bici urbana',
  ebike: 'e-bike',
}

export type RouteCollectionItem = {
  slug: string
  title: string
  routeType: string | null
  distanceMeters: number
  elevationGainMeters: number
  updatedAt: string | null
}

export type RouteCollection = {
  provinceSlug: string
  bikeType: BikeType
  /** Rutas reales que cumplen (puede ser más que las listadas). */
  total: number
  routes: RouteCollectionItem[]
}

export type RouteCollectionsData = {
  generatedAt: string
  collections: RouteCollection[]
}

export function bikeFromCollectionSlug(slug: string | undefined): BikeType | null {
  if (!slug) return null
  const hit = (Object.entries(BIKE_COLLECTION_SLUG) as Array<[BikeType, string]>).find(([, s]) => s === slug)
  return hit ? hit[0] : null
}

export function routeCollectionPath(provinceSlug: string, bikeType: BikeType): string {
  return `${ROUTE_COLLECTIONS_INDEX_PATH}/${provinceSlug}/${BIKE_COLLECTION_SLUG[bikeType]}`
}

const COORD_RE = /-?\d{1,3}\.\d{3,}/
/**
 * Título apto para un listado: sin coordenadas (salidas «Estoy aquí» o puntos sueltos del
 * mapa), sin código postal ni «Spain». Si no queda un nombre útil, uno genérico con la distancia.
 */
export function collectionRouteTitle(r: Pick<PublicRouteSeo, 'title' | 'routeType' | 'distanceMeters'>): string {
  const cleaned = r.title
    .replace(/,\s*\d{5}\b/g, '')
    .replace(/,\s*(Spain|España)\b/gi, '')
    .replace(/,\s*(Community of Madrid|Comunidad de Madrid)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned || COORD_RE.test(cleaned) || /estoy aqu[ií]/i.test(cleaned) || cleaned.length < 4) {
    const kind = r.routeType === 'circular' ? 'Ruta circular' : r.routeType === 'out_and_back' ? 'Ruta de ida y vuelta' : 'Ruta'
    return `${kind} de ${fmtKm(r.distanceMeters)}`
  }
  return cleaned.length > 80 ? `${cleaned.slice(0, 79).trimEnd()}…` : cleaned
}

/**
 * Agrupa las rutas públicas por provincia × bici y devuelve solo los grupos con al menos
 * `min` rutas reales. Orden: provincia (orden de `PROVINCES`) y tipo de bici.
 */
export function groupRouteCollections(routes: readonly PublicRouteSeo[], min = ROUTE_COLLECTION_MIN): RouteCollection[] {
  const groups = new Map<string, PublicRouteSeo[]>()
  for (const r of routes) {
    if (!r.bikeType || !r.provinceSlug || !provinceBySlug(r.provinceSlug)) continue
    const key = `${r.provinceSlug}|${r.bikeType}`
    const list = groups.get(key)
    if (list) list.push(r)
    else groups.set(key, [r])
  }
  const order = new Map(PROVINCES.map((p, i) => [p.slug, i]))
  const out: RouteCollection[] = []
  for (const [key, list] of groups) {
    const unique = [...new Map(list.map((r) => [r.slug, r])).values()]
    if (unique.length < min) continue
    const [provinceSlug, bikeType] = key.split('|') as [string, BikeType]
    unique.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') || a.slug.localeCompare(b.slug))
    out.push({
      provinceSlug,
      bikeType,
      total: unique.length,
      routes: unique.slice(0, ROUTE_COLLECTION_LIST_MAX).map((r) => ({
        slug: r.slug,
        title: collectionRouteTitle(r),
        routeType: r.routeType,
        distanceMeters: r.distanceMeters,
        elevationGainMeters: r.elevationGainMeters,
        updatedAt: r.updatedAt,
      })),
    })
  }
  out.sort(
    (a, b) =>
      (order.get(a.provinceSlug) ?? 99) - (order.get(b.provinceSlug) ?? 99) ||
      BIKE_ORDER.indexOf(a.bikeType) - BIKE_ORDER.indexOf(b.bikeType),
  )
  return out
}

/** Colección a la que pertenece una ruta, si su página existe. */
export function collectionForRoute(
  route: Pick<PublicRouteSeo, 'slug'>,
  collections: readonly RouteCollection[],
): RouteCollection | null {
  return collections.find((c) => c.routes.some((r) => r.slug === route.slug)) ?? null
}

export function fmtKm(meters: number): string {
  return `${(meters / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`
}

export function fmtMetres(meters: number): string {
  return `${Math.round(meters).toLocaleString('es-ES')} m`
}

function loop(routeType: string | null): string {
  if (routeType === 'circular') return 'circular'
  if (routeType === 'out_and_back') return 'ida y vuelta'
  return 'de A a B'
}

/** «42,5 km · ≈ 610 m+ · circular» */
export function routeItemFacts(r: RouteCollectionItem): string {
  return [
    fmtKm(r.distanceMeters),
    r.elevationGainMeters > 0 ? `≈ ${fmtMetres(r.elevationGainMeters)}+` : null,
    loop(r.routeType),
  ]
    .filter(Boolean)
    .join(' · ')
}

export const ROUTE_COLLECTION_DISCLAIMER =
  'Rutas compartidas por ciclistas de la comunidad de PedalMap. La distancia y el desnivel salen del mapa y del modelo de elevación: son una estimación, no una medición. Revisa el recorrido, el tráfico y el estado de las vías antes de salir.'

export type RouteCollectionMeta = {
  path: string
  title: string
  description: string
  heading: string
  intro: string[]
  jsonLd: object[]
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function routeCollectionMeta(collection: RouteCollection, province: Province): RouteCollectionMeta {
  const path = routeCollectionPath(collection.provinceSlug, collection.bikeType)
  const bike = BIKE_COLLECTION_TITLE[collection.bikeType]
  const n = collection.total
  const dist = collection.routes.map((r) => r.distanceMeters)
  const heading = `Rutas en ${bike} por ${province.name}`
  const range = `de ${fmtKm(Math.min(...dist))} a ${fmtKm(Math.max(...dist))}`
  const description = `${n} rutas reales en ${bike} con salida en ${province.name} (${range}), compartidas por la comunidad de PedalMap. Mira el mapa y el perfil y expórtalas en GPX.`
  return {
    path,
    title: `${n} rutas en ${bike} por ${province.name} | PedalMap`,
    description,
    heading,
    intro: [
      `${n} rutas en ${bike} con salida en la provincia de ${province.name} (${province.community}), ${range} y una distancia mediana de ${fmtKm(median(dist))}. Ábrelas para ver el mapa y el perfil, cópialas a tu planificador o expórtalas en GPX.`,
      ROUTE_COLLECTION_DISCLAIMER,
    ],
    jsonLd: [
      webPageJsonLd({ path, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Rutas en bici', path: ROUTE_COLLECTIONS_INDEX_PATH },
        { name: heading, path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: heading,
        numberOfItems: collection.routes.length,
        itemListElement: collection.routes.map((r, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: r.title,
          url: `${SITE_ORIGIN}${publicRoutePath(r.slug)}`,
        })),
      },
    ],
  }
}

export function routeCollectionsIndexMeta(collections: readonly RouteCollection[]): RouteCollectionMeta {
  const heading = 'Rutas en bici por provincia y tipo de bici'
  const description =
    'Rutas reales de la comunidad de PedalMap agrupadas por provincia y por bici: carretera, gravel, MTB, urbana y e-bike. Mapa, perfil y GPX.'
  return {
    path: ROUTE_COLLECTIONS_INDEX_PATH,
    title: 'Rutas en bici por provincia: carretera, gravel y MTB | PedalMap',
    description,
    heading,
    intro: [
      `Cada página reúne al menos ${ROUTE_COLLECTION_MIN} rutas reales compartidas por ciclistas de PedalMap con salida en esa provincia y para ese tipo de bici. ${
        collections.length > 0
          ? `Ahora mismo hay ${collections.length} ${collections.length === 1 ? 'página' : 'páginas'}; salen más a medida que la comunidad comparte rutas.`
          : 'Todavía no hay ninguna provincia con suficientes rutas: comparte la tuya y ayúdanos a abrir la primera.'
      }`,
      'Para que tu ruta aparezca, márcala como pública y comparte su enlace desde PedalMap.',
    ],
    jsonLd: [
      webPageJsonLd({ path: ROUTE_COLLECTIONS_INDEX_PATH, name: heading, description }),
      breadcrumbJsonLd([
        { name: 'PedalMap', path: '/' },
        { name: 'Rutas en bici', path: ROUTE_COLLECTIONS_INDEX_PATH },
      ]),
    ],
  }
}

/** Valida lo que llega de `/data/rutas-bici.json` (la web no se fía del formato). */
export function parseRouteCollectionsData(raw: unknown): RouteCollectionsData {
  const obj = (raw ?? {}) as Partial<RouteCollectionsData>
  const list = Array.isArray(obj.collections) ? obj.collections : []
  const collections = list.filter(
    (c): c is RouteCollection =>
      !!c &&
      typeof c.provinceSlug === 'string' &&
      !!provinceBySlug(c.provinceSlug) &&
      c.bikeType in BIKE_COLLECTION_SLUG &&
      Array.isArray(c.routes) &&
      c.routes.length >= ROUTE_COLLECTION_MIN,
  )
  return { generatedAt: typeof obj.generatedAt === 'string' ? obj.generatedAt : '', collections }
}
