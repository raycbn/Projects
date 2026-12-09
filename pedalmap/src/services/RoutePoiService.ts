import type { RouteGeometry } from '@/domain/types'
import type { RoutePoi, RoutePoiCatalogRecord } from '@/domain/routePoiCatalog'
import { buildRoutePoisAlongRoute } from '@/domain/routePoiCatalog'
import { routingAuthHeaders } from '@/lib/routingAuth'
import { isNativeApp } from '@/lib/platform'
import { buildRoutePoiQuery, runOverpass, toLiveRecords } from '@/domain/routePoiLive'

interface RoutePoiRegion {
  id: string
  label: string
  bbox: [number, number, number, number]
  snapshotAt: string
  url: string
  count: number
}

interface RoutePoiManifest {
  version: number
  license: 'ODbL-1.0'
  attribution: string
  regions: RoutePoiRegion[]
}

interface RoutePoiCatalogFile extends RoutePoiManifest {
  region: string
  regionLabel: string
  snapshotAt: string
  sourceUrl: string
  items: RoutePoiCatalogRecord[]
}

export interface RoutePoiResult {
  pois: RoutePoi[]
  coverageAvailable: boolean
  coverageLabels: string[]
  snapshotAt?: string
  degraded: boolean
  reason?: string
}

/**
 * The catalogue (~240 MB, 55 regions) is not packed into the Android app: the app
 * downloads only the regions a route crosses from pedalmap.es, like the web does.
 */
const NATIVE_DATA_ORIGIN = 'https://pedalmap.es'
function poiDataUrl(path: string): string {
  const clean = path.replace(/^\/+/, '')
  if (isNativeApp()) return `${NATIVE_DATA_ORIGIN}/${clean}`
  // Pre-producción: el catálogo se lee de producción para no duplicar cientos de MB en Hosting.
  const origin = String(import.meta.env.VITE_ROUTE_POI_ORIGIN || '').replace(/\/+$/, '')
  if (origin) return `${origin}/${clean}`
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${clean}`
}
const DATA_ROOT = 'data/route-pois/'
const API_URL = (import.meta.env.VITE_PEDALMAP_API_URL || '').replace(/\/+$/, '')
/** Points sent to the live POI lookup (Worker caps at 160). */
const LIVE_MAX_POINTS = 150
const LIVE_TIMEOUT_MS = 30_000

type LiveFetch = (coords: [number, number][]) => Promise<RoutePoiCatalogRecord[] | null>

export class RoutePoiService {
  private manifestPromise: Promise<RoutePoiManifest> | null = null
  private readonly regionCache = new Map<string, Promise<RoutePoiCatalogFile>>()

  constructor(private readonly liveFetch: LiveFetch = fetchLiveRoutePois) {}

  async fetchForRoute(geometry: RouteGeometry): Promise<RoutePoiResult> {
    if (geometry.coordinates.length < 2) {
      return {
        pois: [],
        coverageAvailable: false,
        coverageLabels: [],
        degraded: false,
      }
    }

    let manifest: RoutePoiManifest | null = null
    try {
      manifest = await this.getManifest()
    } catch {
      manifest = null
    }

    const regions = manifest
      ? manifest.regions.filter((region) => routeIntersectsBounds(geometry.coordinates, region.bbox))
      : []
    // Outside Spain/Portugal/Andorra/France (or crossing out of them) the catalogue
    // is incomplete, so the corridor is also looked up live in OpenStreetMap.
    const needsLive = !manifest || routeLeavesCoverage(geometry.coordinates, manifest.regions)

    const [catalogs, live] = await Promise.all([
      Promise.all(regions.map((region) => this.getRegion(region).catch(() => null))),
      needsLive ? this.liveFetch(sampleCoords(geometry.coordinates, LIVE_MAX_POINTS)) : Promise.resolve(null),
    ])

    const records = new Map<string, RoutePoiCatalogRecord>()
    for (const catalog of catalogs) {
      for (const item of catalog?.items ?? []) records.set(item.id, item)
    }
    for (const item of live ?? []) records.set(item.id, item)

    const catalogFailed = catalogs.some((c) => c === null) || (!manifest && !live)
    const coverageAvailable = catalogs.some(Boolean) || live !== null
    if (!coverageAvailable) {
      return {
        pois: [],
        coverageAvailable: false,
        coverageLabels: [],
        degraded: catalogFailed,
        reason: catalogFailed ? 'catalog_unavailable' : 'outside_coverage',
      }
    }

    return {
      pois: buildRoutePoisAlongRoute(geometry, [...records.values()]),
      coverageAvailable: true,
      coverageLabels: [
        ...regions.filter((_, i) => catalogs[i]).map((region) => region.label),
        ...(live !== null ? ['OpenStreetMap'] : []),
      ],
      snapshotAt: catalogs
        .map((catalog) => catalog?.snapshotAt)
        .filter((v): v is string => Boolean(v))
        .sort()
        .at(-1),
      degraded: catalogFailed || (needsLive && live === null),
    }
  }

  private getManifest(): Promise<RoutePoiManifest> {
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(poiDataUrl(`${DATA_ROOT}manifest.json`), {
        headers: { Accept: 'application/json' },
        cache: 'force-cache',
      }).then(async (response) => {
        if (!response.ok) throw new Error(`POI manifest HTTP ${response.status}`)
        const manifest = (await response.json()) as RoutePoiManifest
        if (!Array.isArray(manifest.regions) || manifest.license !== 'ODbL-1.0') {
          throw new Error('Invalid POI manifest')
        }
        return manifest
      }).catch((error) => {
        this.manifestPromise = null
        throw error
      })
    }
    return this.manifestPromise
  }

  private getRegion(region: RoutePoiRegion): Promise<RoutePoiCatalogFile> {
    const cached = this.regionCache.get(region.id)
    if (cached) return cached

    const request = fetch(poiDataUrl(region.url), {
      headers: { Accept: 'application/json' },
      cache: 'force-cache',
    }).then(async (response) => {
      if (!response.ok) throw new Error(`POI region HTTP ${response.status}`)
      const catalog = (await response.json()) as RoutePoiCatalogFile
      if (
        catalog.region !== region.id ||
        catalog.license !== 'ODbL-1.0' ||
        !Array.isArray(catalog.items)
      ) {
        throw new Error('Invalid POI region catalogue')
      }
      return catalog
    }).catch((error) => {
      this.regionCache.delete(region.id)
      throw error
    })

    this.regionCache.set(region.id, request)
    return request
  }
}

/** True when some stretch of the route lies outside every catalogue region. */
export function routeLeavesCoverage(
  coordinates: RouteGeometry['coordinates'],
  regions: Array<{ bbox: [number, number, number, number] }>,
): boolean {
  const step = Math.max(1, Math.floor(coordinates.length / 400))
  for (let i = 0; i < coordinates.length; i += step) {
    const [lng, lat] = coordinates[i]
    const inside = regions.some(
      ({ bbox: [minLon, minLat, maxLon, maxLat] }) =>
        lng >= minLon && lng <= maxLon && lat >= minLat && lat <= maxLat,
    )
    if (!inside) return true
  }
  return false
}

function sampleCoords(coords: [number, number][], max: number): [number, number][] {
  if (coords.length <= max) return coords
  const out: [number, number][] = []
  for (let i = 0; i < max; i += 1) {
    out.push(coords[Math.round((i * (coords.length - 1)) / (max - 1))])
  }
  return out
}

/**
 * Outside the static catalogue: ask Overpass straight from the user's device first
 * (public Overpass instances often throttle Cloudflare's shared IPs), then the
 * Worker (cached) as a fallback.
 */
async function fetchLiveRoutePois(coords: [number, number][]): Promise<RoutePoiCatalogRecord[] | null> {
  const direct = await runOverpass(buildRoutePoiQuery(coords), { timeoutMs: 12_000 }).catch(() => null)
  if (direct) return toLiveRecords(direct) as RoutePoiCatalogRecord[]
  return fetchLiveRoutePoisViaWorker(coords)
}

async function fetchLiveRoutePoisViaWorker(coords: [number, number][]): Promise<RoutePoiCatalogRecord[] | null> {
  if (!API_URL) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LIVE_TIMEOUT_MS)
  try {
    const res = await fetch(`${API_URL}/osm/route-pois`, {
      method: 'POST',
      headers: await routingAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ coords: coords.map(([lng, lat]) => [+lng.toFixed(5), +lat.toFixed(5)]) }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { items?: RoutePoiCatalogRecord[]; degraded?: boolean }
    if (data.degraded || !Array.isArray(data.items)) return null
    return data.items
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function routeIntersectsBounds(
  coordinates: RouteGeometry["coordinates"],
  bounds: [number, number, number, number],
): boolean {
  if (coordinates.length < 2) return false
  for (let index = 1; index < coordinates.length; index += 1) {
    if (segmentIntersectsBounds(coordinates[index - 1], coordinates[index], bounds)) {
      return true
    }
  }
  return false
}

function segmentIntersectsBounds(
  start: [number, number],
  end: [number, number],
  bounds: [number, number, number, number],
): boolean {
  const [minLon, minLat, maxLon, maxLat] = bounds
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  let tMin = 0
  let tMax = 1
  const constraints: Array<[number, number]> = [
    [-dx, start[0] - minLon],
    [dx, maxLon - start[0]],
    [-dy, start[1] - minLat],
    [dy, maxLat - start[1]],
  ]

  for (const [p, q] of constraints) {
    if (p === 0) {
      if (q < 0) return false
      continue
    }
    const ratio = q / p
    if (p < 0) {
      if (ratio > tMax) return false
      tMin = Math.max(tMin, ratio)
    } else {
      if (ratio < tMin) return false
      tMax = Math.min(tMax, ratio)
    }
  }
  return tMin <= tMax
}

export const routePoiService = new RoutePoiService()
