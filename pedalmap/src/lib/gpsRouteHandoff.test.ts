import { describe, expect, it, vi } from 'vitest'
import {
  buildInstructionAtMeters,
  instructionStepFromDistance,
  stashGpsRoute,
  takeGpsRoute,
} from './gpsRouteHandoff'

describe('gpsRouteHandoff instruction distances', () => {
  it('spaces thresholds evenly along the route', () => {
    expect(buildInstructionAtMeters(['a', 'b', 'c'], 300)).toEqual([0, 100, 200])
  })

  it('uses real maneuver positions for navigation thresholds', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      setItem: (key: string, value: string) => store.set(key, value),
      getItem: (key: string) => store.get(key) ?? null,
      removeItem: (key: string) => store.delete(key),
    })

    stashGpsRoute({
      title: 'Ruta test',
      bikeType: 'road',
      geometry: { type: 'LineString', coordinates: [[-3.7, 40.4], [-3.6, 40.5]] },
      instructions: ['Texto 1', 'Texto 2'],
      instructionAtMeters: [0, 1000],
      maneuvers: [
        { instruction: 'Gira a la derecha', position: { lat: 40.41, lng: -3.69 }, distanceMeters: 275 },
        { instruction: 'Gira a la izquierda', position: { lat: 40.42, lng: -3.68 }, distanceMeters: 840 },
      ],
    })

    expect(takeGpsRoute()?.instructions).toEqual(['Gira a la derecha', 'Gira a la izquierda'])
    expect(takeGpsRoute()?.instructionAtMeters).toEqual([275, 840])
    vi.unstubAllGlobals()
  })

  it('advances step by distance, not progress*N jumps', () => {
    const thresholds = [0, 100, 200]
    expect(instructionStepFromDistance(0, thresholds)).toBe(0)
    expect(instructionStepFromDistance(99, thresholds)).toBe(0)
    expect(instructionStepFromDistance(100, thresholds)).toBe(1)
    expect(instructionStepFromDistance(250, thresholds)).toBe(2)
  })
})
