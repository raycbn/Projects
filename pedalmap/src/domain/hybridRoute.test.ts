import { describe, expect, it } from 'vitest'
import type { RouteDraft } from '@/domain/types'
import {
  composeHybridRouteDraft,
  createEditableRouteSegments,
  getManualSegmentCount,
} from './hybridRoute'

function draftFixture(): RouteDraft {
  return {
    title: 'Prueba',
    type: 'map_trace',
    bikeType: 'road',
    preferences: [],
    waypoints: [
      { id: 'start', name: 'Inicio', position: { lat: 40, lng: -3 }, order: 0, kind: 'start' },
      { id: 'via', name: 'Paso', position: { lat: 40, lng: -2.99 }, order: 1, kind: 'via' },
      { id: 'end', name: 'Fin', position: { lat: 40, lng: -2.98 }, order: 2, kind: 'end' },
    ],
    geometry: {
      type: 'LineString',
      coordinates: [
        [-3, 40],
        [-2.995, 40],
        [-2.99, 40],
        [-2.985, 40],
        [-2.98, 40],
      ],
    },
    elevationProfile: [
      { distanceMeters: 0, elevationMeters: 100 },
      { distanceMeters: 425, elevationMeters: 115 },
      { distanceMeters: 850, elevationMeters: 130 },
      { distanceMeters: 1275, elevationMeters: 145 },
      { distanceMeters: 1700, elevationMeters: 160 },
    ],
    stats: {
      distanceMeters: 1700,
      elevationGainMeters: 60,
      elevationLossMeters: 0,
      estimatedDurationSeconds: 300,
      difficulty: 'easy',
    },
  }
}

describe('createEditableRouteSegments', () => {
  it('splits the original route at ordered waypoints', () => {
    const segments = createEditableRouteSegments(draftFixture())
    expect(segments).toHaveLength(2)
    expect(segments[0].geometry.coordinates).toEqual([
      [-3, 40],
      [-2.995, 40],
      [-2.99, 40],
    ])
    expect(segments[1].geometry.coordinates).toEqual([
      [-2.99, 40],
      [-2.985, 40],
      [-2.98, 40],
    ])
    expect(segments.every((segment) => segment.mode === 'automatic')).toBe(true)
  })

  it('preserves a manual leg only while its endpoints still match', () => {
    const base = draftFixture()
    const segments = createEditableRouteSegments(base)
    segments[0] = {
      ...segments[0],
      mode: 'manual',
      geometry: {
        type: 'LineString',
        coordinates: [
          [-3, 40],
          [-2.998, 40.001],
          [-2.99, 40],
        ],
      },
    }
    const edited = { ...base, routeSegments: segments }
    expect(createEditableRouteSegments(edited)[0].mode).toBe('manual')

    const moved = {
      ...edited,
      waypoints: edited.waypoints.map((waypoint) =>
        waypoint.id === 'start'
          ? { ...waypoint, position: { lat: 40.01, lng: -3 } }
          : waypoint,
      ),
    }
    expect(createEditableRouteSegments(moved)[0].mode).toBe('automatic')
  })

  it('keeps a circular route as one editable loop segment', () => {
    const base = draftFixture()
    const circular: RouteDraft = {
      ...base,
      type: 'circular',
      waypoints: [base.waypoints[0]],
    }
    const segments = createEditableRouteSegments(circular)
    expect(segments).toHaveLength(1)
    expect(segments[0].fromWaypointId).toBe('start')
    expect(segments[0].toWaypointId).toBe('start')
    expect(segments[0].geometry).toEqual(circular.geometry)
  })
})

describe('composeHybridRouteDraft', () => {
  it('preserves manual geometry and flags elevation as incomplete', () => {
    const base = draftFixture()
    const segments = createEditableRouteSegments(base)
    segments[0] = {
      ...segments[0],
      mode: 'manual',
      geometry: {
        type: 'LineString',
        coordinates: [
          [-3, 40],
          [-2.998, 40.001],
          [-2.99, 40],
        ],
      },
    }
    segments[1] = {
      ...segments[1],
      stats: {
        distanceMeters: 850,
        elevationGainMeters: 20,
        elevationLossMeters: 5,
        estimatedDurationSeconds: 180,
        difficulty: 'easy',
      },
      elevationProfile: [
        { distanceMeters: 0, elevationMeters: 120 },
        { distanceMeters: 850, elevationMeters: 140 },
      ],
      instructions: ['Gira a la derecha'],
      maneuvers: [{
        instruction: 'Gira a la derecha',
        position: { lat: 40, lng: -2.985 },
        distanceMeters: 400,
      }],
    }

    const result = composeHybridRouteDraft(base, segments)
    expect(result.geometry.coordinates[0]).toEqual([-3, 40])
    expect(result.geometry.coordinates.at(-1)).toEqual([-2.98, 40])
    expect(result.geometry.coordinates).toContainEqual([-2.998, 40.001])
    expect(result.elevationProfile).toEqual([])
    expect(result.stats.elevationGainMeters).toBe(20)
    expect(result.stats.elevationLossMeters).toBe(5)
    expect(result.instructions).toEqual(['Gira a la derecha'])
    expect(result.maneuvers?.[0].distanceMeters).toBeGreaterThan(400)
    expect(getManualSegmentCount(result.routeSegments)).toBe(1)
    expect(result.surfaceEdges).toBeUndefined()
    expect(result.routeOptions).toBeUndefined()
  })

  it('rejects segments that do not connect', () => {
    const base = draftFixture()
    const segments = createEditableRouteSegments(base)
    segments[1] = {
      ...segments[1],
      geometry: {
        type: 'LineString',
        coordinates: [
          [-2.97, 40.1],
          [-2.98, 40],
        ],
      },
    }
    expect(() => composeHybridRouteDraft(base, segments)).toThrow(/no conecta/i)
  })
})
