import type { RouteGeometry } from '@/domain/types'
import type { RoutePoi, RoutePoiCatalogRecord } from '@/domain/routePoiCatalog'
import { buildRoutePoisAlongRoute } from '@/domain/routePoiCatalog'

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

const DATA_ROOT = `${import.meta.env.BASE_URL}data/route-pois/`

export class RoutePoiService {
  private manifestPromise: Promise<RoutePoiManifest> | null = null
  private readonly regionCache = new Map<string, Promise<RoutePoiCatalogFile>>()

  async fetchForRoute(geometry: RouteGeometry): Promise<RoutePoiResult> {
    if (geometry.coordinates.length < 2) {
      return {
        pois: [],
        coverageAvailable: false,
        coverageLabels: [],
        degraded: false,
      }
    }

    try {
      const manifest = await this.getManifest()
      const regions = manifest.regions.filter((region) =>
        routeIntersectsBounds(geometry.coordinates, region.bbox),
      )

      if (!regions.length) {
        return {
          pois: [],
          coverageAvailable: false,
          coverageLabels: [],
          degraded: false,
          reason: 'outside_coverage',
        }
      }

      const catalogs = await Promise.all(
        regions.map((region) => this.getRegion(region)),
      )
      const records = new Map<string, RoutePoiCatalogRecord>()
      for (const catalog of catalogs) {
        for (const item of catalog.items) records.set(item.id, item)
      }

      return {
        pois: buildRoutePoisAlongRoute(geometry, [...records.values()]),
        coverageAvailable: true,
        coverageLabels: regions.map((region) => region.label),
        snapshotAt: catalogs
          .map((catalog) => catalog.snapshotAt)
          .sort()
          .at(-1),
        degraded: false,
      }
    } catch {
      return {
        pois: [],
        coverageAvailable: false,
        coverageLabels: [],
        degraded: true,
        reason: 'catalog_unavailable',
      }
    }
  }

  private getManifest(): Promise<RoutePoiManifest> {
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(`${DATA_ROOT}manifest.json`, {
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

    const request = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}${region.url}`, {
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
