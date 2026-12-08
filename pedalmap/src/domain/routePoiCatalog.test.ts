import { describe, expect, it } from 'vitest'
import type { RouteGeometry } from '@/domain/types'
import {
  buildRoutePoisAlongRoute,
  spreadPoisAlongRoute,
  type RoutePoi,
  type RoutePoiCatalogRecord,
} from '@/domain/routePoiCatalog'

const geometry: RouteGeometry = {
  type: 'LineString',
  coordinates: [
    [-3.7, 40.4],
    [-3.69, 40.4],
    [-3.68, 40.4],
  ],
}

function record(
  overrides: Partial<RoutePoiCatalogRecord> = {},
): RoutePoiCatalogRecord {
  return {
    id: 'node/1',
    osmType: 'node',
    osmId: 1,
    name: 'Cafetería',
    category: 'food',
    subtype: 'cafe',
    label: 'Cafetería',
    lat: 40.4001,
    lon: -3.695,
    osmUrl: 'https://www.openstreetmap.org/node/1',
    ...overrides,
  }
}

describe('buildRoutePoisAlongRoute', () => {
  it('projects POIs onto the route and sorts them by distance along it', () => {
    const pois = buildRoutePoisAlongRoute(geometry, [
      record({ id: 'node/late', osmId: 3, lon: -3.681 }),
      record({ id: 'node/early', osmId: 2, lon: -3.699 }),
    ])

    expect(pois).toHaveLength(2)
    expect(pois[0].id).toBe('node/early')
    expect(pois[1].id).toBe('node/late')
    expect(pois[0].distanceAlongRouteMeters).toBeLessThan(pois[1].distanceAlongRouteMeters)
    expect(pois[0].distanceFromRouteMeters).toBeLessThan(30)
  })

  it('uses category-specific proximity limits', () => {
    const nearby = record({
      id: 'node/water-near',
      category: 'water',
      subtype: 'drinking_water',
      label: 'Agua etiquetada como potable en OSM',
      lat: 40.405,
      lon: -3.695,
    })
    const farFood = record({
      id: 'node/food-far',
      osmId: 2,
      lat: 40.42,
      lon: -3.695,
    })
    const result = buildRoutePoisAlongRoute(geometry, [nearby, farFood])

    expect(result.map((poi) => poi.id)).toEqual(['node/water-near'])
  })

  it('keeps categories and distinct OSM identities without creating fake categories', () => {
    const result = buildRoutePoisAlongRoute(geometry, [
      record({ id: 'node/1', category: 'food' }),
      record({
        id: 'node/2',
        osmId: 2,
        category: 'bike_service',
        subtype: 'bicycle_shop',
        label: 'Tienda de bicicletas',
      }),
    ])

    expect(result.map((poi) => poi.category)).toEqual(['food', 'bike_service'])
    expect(result.find((poi) => poi.category === 'bike_service')?.label).toBe('Tienda de bicicletas')
  })

  it('rejects invalid coordinates and empty/invalid geometry', () => {
    const invalid = record({ lat: 120, lon: -3.69 })
    expect(buildRoutePoisAlongRoute(geometry, [invalid])).toEqual([])
    expect(buildRoutePoisAlongRoute({ type: 'LineString', coordinates: [] }, [record()])).toEqual([])
    expect(buildRoutePoisAlongRoute(geometry, [record()], 0)).toEqual([])
  })

  it('caps the number of returned POIs', () => {
    const records = Array.from({ length: 20 }, (_, index) =>
      record({
        id: `node/${index + 1}`,
        osmId: index + 1,
        lon: -3.7 + index * 0.0008,
      }),
    )
    expect(buildRoutePoisAlongRoute(geometry, records, 5)).toHaveLength(5)
  })

  it('indexes a Madrid-sized catalogue without scanning every POI against every route vertex', () => {
    const longGeometry: RouteGeometry = {
      type: 'LineString',
      coordinates: Array.from({ length: 861 }, (_, index): [number, number] => [
        -3.7 + (index * 0.45) / 860,
        40.4 + Math.sin(index / 40) * 0.001,
      ]),
    }
    const largeCatalogue = Array.from({ length: 23_374 }, (_, index) =>
      record({
        id: `node/${index + 1}`,
        osmId: index + 1,
        lon: -4.6 + ((index * 7919) % 1549) / 1549 * 1.55,
        lat: 39.8 + ((index * 3571) % 1369) / 1369 * 1.37,
      }),
    )

    const startedAt = Date.now()
    const result = buildRoutePoisAlongRoute(longGeometry, largeCatalogue)
    const elapsedMs = Date.now() - startedAt

    expect(result.length).toBeGreaterThan(0)
    expect(result.length).toBeLessThanOrEqual(300)
    expect(elapsedMs).toBeLessThan(5000)
  })
})

describe('spreadPoisAlongRoute', () => {
  const poi = (id: string, along: number, category: RoutePoi['category'] = 'food', from = 50): RoutePoi =>
    ({
      id,
      category,
      label: id,
      osmUrl: 'https://www.openstreetmap.org/node/1',
      position: { lat: 0, lng: 0 },
      distanceAlongRouteMeters: along,
      distanceFromRouteMeters: from,
    }) as RoutePoi

  it('reparte los puntos por toda la ruta aunque el inicio tenga cientos', () => {
    const start = Array.from({ length: 400 }, (_, i) => poi(`bar${i}`, i))
    const later = [poi('fuente20', 20_000, 'water'), poi('bar30', 30_000), poi('mirador34', 34_000, 'viewpoint')]
    const out = spreadPoisAlongRoute([...start, ...later], 20, 35_000)
    expect(out).toHaveLength(20)
    expect(out.map((p) => p.id)).toEqual(expect.arrayContaining(['fuente20', 'bar30', 'mirador34']))
    // ordenados por distancia en ruta
    expect(out.map((p) => p.distanceAlongRouteMeters)).toEqual([...out.map((p) => p.distanceAlongRouteMeters)].sort((a, b) => a - b))
  })

  it('prefiere agua y variedad dentro de un tramo saturado', () => {
    const many = Array.from({ length: 50 }, (_, i) => poi(`bar${i}`, 100 + i))
    const out = spreadPoisAlongRoute([...many, poi('fuente', 500, 'water', 300)], 2, 900)
    expect(out.map((p) => p.category)).toContain('water')
  })

  it('devuelve todos si caben', () => {
    expect(spreadPoisAlongRoute([poi('a', 5), poi('b', 1)], 10).map((p) => p.id)).toEqual(['b', 'a'])
  })
})
