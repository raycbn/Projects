import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteGeometry } from '@/domain/types'
import { RoutePoiService } from '@/services/RoutePoiService'
import type { RoutePoiCatalogRecord } from '@/domain/routePoiCatalog'

const geometry: RouteGeometry = {
  type: 'LineString',
  coordinates: [
    [-3.7, 40.4],
    [-3.69, 40.41],
  ],
}

const manifest = {
  version: 1,
  license: 'ODbL-1.0',
  attribution: '© OpenStreetMap contributors',
  regions: [
    {
      id: 'madrid',
      label: 'Comunidad de Madrid',
      bbox: [-4.6, 39.8, -3.0, 41.2],
      snapshotAt: '2026-11-19T21:22:20Z',
      url: '/data/route-pois/madrid.json',
      count: 1,
    },
    {
      id: 'bbox-only',
      label: 'No atravesada por la línea',
      bbox: [-3.699, 40.405, -3.698, 40.406],
      snapshotAt: '2026-11-19T21:22:20Z',
      url: '/data/route-pois/bbox-only.json',
      count: 1,
    },
  ],
}

const catalog = {
  region: 'madrid',
  regionLabel: 'Comunidad de Madrid',
  snapshotAt: '2026-11-19T21:22:20Z',
  generatedAt: null,
  license: 'ODbL-1.0',
  attribution: '© OpenStreetMap contributors · Extracto de Geofabrik',
  sourceUrl: 'https://download.geofabrik.de/europe/spain/madrid/',
  bbox: [-4.589539, 39.88116, -3.050423, 41.16864],
  count: 1,
  categoryCounts: { food: 1 },
  items: [
    {
      id: 'node/1',
      osmType: 'node',
      osmId: 1,
      name: 'Café de prueba',
      category: 'food',
      subtype: 'cafe',
      label: 'Cafetería',
      lat: 40.405,
      lon: -3.695,
      osmUrl: 'https://www.openstreetmap.org/node/1',
    },
  ],
}

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('RoutePoiService', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the matching regional static catalogue and projects its POIs', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/manifest.json')) return response(manifest)
      if (url.endsWith('/madrid.json')) return response(catalog)
      if (url.endsWith('/bbox-only.json')) return response({ ...catalog, region: 'bbox-only' })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    const service = new RoutePoiService()
    const result = await service.fetchForRoute(geometry)

    expect(result.coverageAvailable).toBe(true)
    expect(result.coverageLabels).toEqual(['Comunidad de Madrid'])
    expect(result.snapshotAt).toBe('2026-11-19T21:22:20Z')
    expect(result.pois).toHaveLength(1)
    expect(result.pois[0].name).toBe('Café de prueba')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/bbox-only.json'))).toBe(false)
  })

  it('loads every regional catalogue crossed by a route and deduplicates shared POIs', async () => {
    const multiRegionManifest = {
      ...manifest,
      regions: [
        manifest.regions[0],
        {
          id: 'crossed-region',
          label: 'Región atravesada',
          // The route segment crosses this box while both route endpoints remain outside.
          bbox: [-3.696, 40.404, -3.694, 40.406],
          snapshotAt: '2026-11-20T12:00:00Z',
          url: '/data/route-pois/crossed-region.json',
          count: 1,
        },
      ],
    }
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/manifest.json')) return response(multiRegionManifest)
      if (url.endsWith('/madrid.json')) return response(catalog)
      if (url.endsWith('/crossed-region.json')) {
        return response({ ...catalog, region: 'crossed-region', regionLabel: 'Región atravesada' })
      }
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await new RoutePoiService().fetchForRoute(geometry)

    expect(result.coverageAvailable).toBe(true)
    expect(result.coverageLabels).toEqual(['Comunidad de Madrid', 'Región atravesada'])
    expect(result.pois).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/crossed-region.json'))).toBe(true)
  })

  it('reuses the in-memory manifest and regional data', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      return url.endsWith('/manifest.json') ? response(manifest) : response(catalog)
    })
    vi.stubGlobal('fetch', fetchMock)

    const service = new RoutePoiService()
    await service.fetchForRoute(geometry)
    await service.fetchForRoute(geometry)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not download regional catalogues for routes outside current coverage', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(manifest))
    vi.stubGlobal('fetch', fetchMock)

    const service = new RoutePoiService(async () => null)
    const outside: RouteGeometry = {
      type: 'LineString',
      coordinates: [
        [-0.4, 39.4],
        [-0.3, 39.5],
      ],
    }
    const result = await service.fetchForRoute(outside)

    expect(result.coverageAvailable).toBe(false)
    expect(result.reason).toBe('outside_coverage')
    expect(result.pois).toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('degrades safely when the manifest is unavailable or invalid', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ license: 'unknown', regions: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await new RoutePoiService(async () => null).fetchForRoute(geometry)
    expect(result.degraded).toBe(true)
    expect(result.reason).toBe('catalog_unavailable')
    expect(result.pois).toEqual([])
  })

  it('outside the catalogue, looks the corridor up live and merges it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(manifest)))
    const live = vi.fn(async () => [
      { ...catalog.items[0], id: 'node/9', name: 'Café do Porto', lat: 41.15, lon: -8.61 } as RoutePoiCatalogRecord,
    ])
    const porto: RouteGeometry = {
      type: 'LineString',
      coordinates: [
        [-8.62, 41.14],
        [-8.6, 41.16],
      ],
    }
    const result = await new RoutePoiService(live).fetchForRoute(porto)
    expect(live).toHaveBeenCalledTimes(1)
    expect(result.coverageAvailable).toBe(true)
    expect(result.coverageLabels).toEqual(['OpenStreetMap'])
    expect(result.pois.map((p) => p.name)).toEqual(['Café do Porto'])
  })

  it('inside the catalogue it never calls the live lookup', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith('/manifest.json') ? response(manifest) : response(catalog)))
    const live = vi.fn(async () => [])
    await new RoutePoiService(live).fetchForRoute(geometry)
    expect(live).not.toHaveBeenCalled()
  })

  it('reports degraded when the live lookup fails outside coverage', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(manifest)))
    const result = await new RoutePoiService(async () => null).fetchForRoute({
      type: 'LineString',
      coordinates: [[-46.63, -23.55], [-46.7, -23.6]],
    })
    expect(result.coverageAvailable).toBe(false)
    expect(result.reason).toBe('outside_coverage')
  })
})

describe('RoutePoiService en la app Android', () => {
  it('descarga el catálogo de pedalmap.es, no del paquete de la app', async () => {
    vi.resetModules()
    vi.doMock('@/lib/platform', () => ({ isNativeApp: () => true }))
    const urls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      urls.push(String(input))
      return String(input).endsWith('/manifest.json') ? response(manifest) : response(catalog)
    }))
    const { RoutePoiService: NativeService } = await import('@/services/RoutePoiService')
    await new NativeService(async () => null).fetchForRoute(geometry)
    expect(urls[0]).toBe('https://pedalmap.es/data/route-pois/manifest.json')
    expect(urls).toContain('https://pedalmap.es/data/route-pois/madrid.json')
    vi.doUnmock('@/lib/platform')
  })
})
