import { describe, expect, it } from 'vitest'
import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { buildRoadbookModel } from '@/lib/roadbook'

const route: RouteDraft = {
  title: '  Vuelta de prueba  ',
  type: 'circular',
  bikeType: 'gravel',
  preferences: [],
  waypoints: [
    { id: 'end', name: 'Llegada', position: { lat: 40.4, lng: -3.7 }, order: 2, kind: 'end' },
    { id: 'start', name: 'Salida', position: { lat: 40.5, lng: -3.8 }, order: 0, kind: 'start' },
    { id: 'via', position: { lat: 40.45, lng: -3.75 }, order: 1, kind: 'via' },
  ],
  geometry: { type: 'LineString', coordinates: [[-3.8, 40.5], [-3.7, 40.4]] },
  elevationProfile: [],
  stats: {
    distanceMeters: 20_000,
    elevationGainMeters: 500,
    elevationLossMeters: 480,
    estimatedDurationSeconds: 4_000,
    difficulty: 'moderate',
  },
  instructions: ['Gira a la derecha', 'Continúa recto'],
  maneuvers: [
    { instruction: 'Segunda maniobra', position: { lat: 40.45, lng: -3.75 }, distanceMeters: 4_000 },
    { instruction: 'Primera maniobra', position: { lat: 40.48, lng: -3.78 }, distanceMeters: 1_000 },
    { instruction: 'Distancia inválida', position: { lat: 40.4, lng: -3.7 }, distanceMeters: 25_000 },
    { instruction: ' ', position: { lat: 40.4, lng: -3.7 }, distanceMeters: 5_000 },
  ],
}

const pois: RoutePoi[] = [
  {
    id: 'node/2', osmType: 'node', osmId: 2, name: 'Fuente', category: 'water',
    subtype: 'drinking_water', label: 'Fuente', position: { lat: 40.45, lng: -3.75 },
    distanceAlongRouteMeters: 5_000, distanceFromRouteMeters: 40,
    osmUrl: 'https://www.openstreetmap.org/node/2',
  },
  {
    id: 'node/1', osmType: 'node', osmId: 1, name: 'Café', category: 'food',
    subtype: 'cafe', label: 'Cafetería', position: { lat: 40.48, lng: -3.78 },
    distanceAlongRouteMeters: 2_000, distanceFromRouteMeters: 100,
    osmUrl: 'https://www.openstreetmap.org/node/1',
  },
  {
    id: 'node/3', osmType: 'node', osmId: 3, name: 'URL externa', category: 'food',
    subtype: 'cafe', label: 'Cafetería', position: { lat: 40.49, lng: -3.79 },
    distanceAlongRouteMeters: 3_000, distanceFromRouteMeters: 100,
    osmUrl: 'https://example.com/node/3',
  },
]

describe('buildRoadbookModel', () => {
  it('sorts real maneuvers and waypoints by route order', () => {
    const model = buildRoadbookModel(route, pois)

    expect(model.title).toBe('Vuelta de prueba')
    expect(model.bikeLabel).toBe('Gravel')
    expect(model.routeTypeLabel).toBe('Circular')
    expect(model.waypoints.map((point) => point.name)).toEqual(['Salida', 'Punto intermedio', 'Llegada'])
    expect(model.maneuvers.map((turn) => turn.distanceMeters)).toEqual([1_000, 4_000])
    expect(model.fallbackInstructions).toEqual([])
  })

  it('sorts route POIs, filters non-OSM URLs, and retains kilometre and offset data', () => {
    const model = buildRoadbookModel(route, pois)

    expect(model.points.map((point) => point.name)).toEqual(['Café', 'Fuente'])
    expect(model.points[0].distanceAlongRouteMeters).toBe(2_000)
    expect(model.points[1].distanceFromRouteMeters).toBe(40)
    expect(model.points[1].categoryLabel).toBe('Fuentes')
    expect(model.totalPoints).toBe(2)
    expect(model.omittedPoints).toBe(0)
  })

  it('uses plain instructions without inventing kilometre markers when maneuvers are unavailable', () => {
    const model = buildRoadbookModel(
      { ...route, maneuvers: undefined, instructions: ['  Cruza la plaza  ', ''] },
      [],
    )

    expect(model.maneuvers).toEqual([])
    expect(model.fallbackInstructions).toEqual(['Cruza la plaza'])
  })

  it('marks manual route legs as unvalidated in the printable roadbook model', () => {
    const model = buildRoadbookModel({
      ...route,
      routeSegments: [{
        id: 'leg:start:via',
        fromWaypointId: 'start',
        toWaypointId: 'via',
        mode: 'manual',
        geometry: {
          type: 'LineString',
          coordinates: [[-3.8, 40.5], [-3.77, 40.47], [-3.75, 40.45]],
        },
      }],
    }, [])

    expect(model.manualSegmentCount).toBe(1)
  })

  it('limits printed POIs to 50 while preserving the total count', () => {
    const many = Array.from({ length: 55 }, (_, index): RoutePoi => ({
      ...pois[0],
      id: `node/${100 + index}`,
      osmId: 100 + index,
      name: `Fuente ${index}`,
      distanceAlongRouteMeters: index * 100,
      osmUrl: `https://www.openstreetmap.org/node/${100 + index}`,
    }))
    const model = buildRoadbookModel(route, many)

    expect(model.points).toHaveLength(50)
    expect(model.totalPoints).toBe(55)
    expect(model.omittedPoints).toBe(5)
  })
})
