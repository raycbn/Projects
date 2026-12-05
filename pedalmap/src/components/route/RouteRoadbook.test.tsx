import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { RouteRoadbook } from '@/components/route/RouteRoadbook'
import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'

const route: RouteDraft = {
  title: 'Ruta de prueba',
  type: 'circular',
  bikeType: 'gravel',
  preferences: [],
  waypoints: [
    { id: 'start', name: 'Salida', position: { lat: 40.5, lng: -3.8 }, order: 0, kind: 'start' },
    { id: 'end', name: 'Llegada', position: { lat: 40.4, lng: -3.7 }, order: 1, kind: 'end' },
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
  instructions: ['Gira a la derecha'],
  maneuvers: [
    {
      instruction: 'Gira a la derecha',
      position: { lat: 40.48, lng: -3.78 },
      distanceMeters: 1_000,
      streetNames: ['Calle Mayor'],
    },
  ],
  routeSegments: [{
    id: 'leg:start:end',
    fromWaypointId: 'start',
    toWaypointId: 'end',
    mode: 'manual',
    geometry: {
      type: 'LineString',
      coordinates: [[-3.8, 40.5], [-3.75, 40.45], [-3.7, 40.4]],
    },
  }],
}

const pois: RoutePoi[] = [{
  id: 'node/1',
  osmType: 'node',
  osmId: 1,
  name: 'Café de prueba',
  category: 'food',
  subtype: 'cafe',
  label: 'Cafetería',
  position: { lat: 40.48, lng: -3.78 },
  distanceAlongRouteMeters: 3_200,
  distanceFromRouteMeters: 125,
  osmUrl: 'https://www.openstreetmap.org/node/1',
}]

describe('RouteRoadbook', () => {
  it('shows a warning when the route contains manually drawn unvalidated legs', () => {
    render(
      <RouteRoadbook
        route={route}
        pois={pois}
        loadingPois={false}
        coverageAvailable
        coverageLabels={['Comunidad de Madrid']}
        snapshotAt="2026-11-19T21:22:20Z"
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /preparar roadbook/i }))

    expect(screen.getByText('Ruta de prueba')).toBeTruthy()
    expect(screen.getByText(/Ruta híbrida/)).toBeTruthy()
    expect(screen.getByText(/no están validados por el motor de routing/i)).toBeTruthy()
    expect(screen.getByText(/Punto a punto|Circular/)).toBeTruthy()
    expect(screen.getByText(/Km 1,0/)).toBeTruthy()
    expect(screen.getByText('Gira a la derecha')).toBeTruthy()
    expect(screen.getByText('Café de prueba')).toBeTruthy()
    expect(screen.getByText(/ODbL 1.0/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /imprimir \/ guardar pdf/i })).toBeTruthy()
  })

  it('calls the browser print dialog only after the user requests it', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(
      <RouteRoadbook
        route={route}
        pois={[]}
        loadingPois={false}
        coverageAvailable={false}
        coverageLabels={[]}
      />,
    )

    expect(print).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /preparar roadbook/i }))
    fireEvent.click(screen.getByRole('button', { name: /imprimir \/ guardar pdf/i }))
    expect(print).toHaveBeenCalledTimes(1)
    print.mockRestore()
  })
})
