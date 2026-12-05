import { describe, expect, it } from 'vitest'
import { buildRoutePoiOverlay } from '@/lib/routePoiOverlay'
import type { RoutePoi } from '@/domain/routePoiCatalog'

const makePoi = (index: number, overrides: Partial<RoutePoi> = {}): RoutePoi => ({
  id: `node/${index}`,
  osmType: 'node',
  osmId: index,
  name: `POI ${index}`,
  category: 'food',
  subtype: 'cafe',
  label: 'Cafetería',
  position: { lat: 40.4 + index * 0.001, lng: -3.7 },
  distanceAlongRouteMeters: index * 1000,
  distanceFromRouteMeters: 45,
  osmUrl: `https://www.openstreetmap.org/node/${index}`,
  ...overrides,
})

describe('buildRoutePoiOverlay', () => {
  it('returns an empty FeatureCollection for no POIs', () => {
    expect(buildRoutePoiOverlay([])).toEqual({ type: 'FeatureCollection', features: [] })
  })

  it('retains category, OSM reference and route distance for map styling', () => {
    const feature = buildRoutePoiOverlay([
      makePoi(1, { category: 'rail_station', subtype: 'railway_station', label: 'Estación ferroviaria' }),
    ]).features[0]

    expect(feature.geometry).toEqual({ type: 'Point', coordinates: [-3.7, 40.401] })
    expect(feature.properties).toMatchObject({
      id: 'node/1',
      category: 'rail_station',
      name: 'POI 1',
      distanceAlongRouteMeters: 1000,
      distanceFromRouteMeters: 45,
      osmUrl: 'https://www.openstreetmap.org/node/1',
    })
  })

  it('orders points and respects the visible marker limit', () => {
    const features = buildRoutePoiOverlay([
      makePoi(3),
      makePoi(1),
      makePoi(2),
    ], 2).features

    expect(features).toHaveLength(2)
    expect(features.map((feature) => feature.properties?.id)).toEqual(['node/1', 'node/2'])
  })
})
