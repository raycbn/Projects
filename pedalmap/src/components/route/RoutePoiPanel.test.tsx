import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { RoutePoiPanel } from '@/components/route/RoutePoiPanel'
import type { RoutePoi } from '@/domain/routePoiCatalog'

const samplePois: RoutePoi[] = [
  {
    id: 'node/1',
    osmType: 'node',
    osmId: 1,
    name: 'Café de prueba',
    category: 'food',
    subtype: 'cafe',
    label: 'Cafetería',
    position: { lat: 40.4, lng: -3.7 },
    distanceAlongRouteMeters: 3200,
    distanceFromRouteMeters: 125,
    osmUrl: 'https://www.openstreetmap.org/node/1',
  },
  {
    id: 'node/2',
    osmType: 'node',
    osmId: 2,
    name: 'Fuente de prueba',
    category: 'water',
    subtype: 'drinking_water',
    label: 'Agua etiquetada como potable en OSM',
    position: { lat: 40.41, lng: -3.69 },
    distanceAlongRouteMeters: 5100,
    distanceFromRouteMeters: 40,
    osmUrl: 'https://www.openstreetmap.org/node/2',
  },
  {
    id: 'node/3',
    osmType: 'node',
    osmId: 3,
    name: 'Tienda Ciclista',
    category: 'bike_service',
    subtype: 'bicycle_shop',
    label: 'Tienda de bicicletas',
    position: { lat: 40.42, lng: -3.68 },
    distanceAlongRouteMeters: 7200,
    distanceFromRouteMeters: 80,
    osmUrl: 'https://www.openstreetmap.org/node/3',
  },
]

describe('RoutePoiPanel', () => {
  it('renders a loading state', () => {
    render(<RoutePoiPanel pois={[]} loading coverageAvailable={false} coverageLabels={[]} />)
    expect(document.querySelector('.animate-pulse-soft')).toBeTruthy()
  })

  it('explains when the route is outside catalogue coverage', () => {
    render(<RoutePoiPanel pois={[]} coverageAvailable={false} coverageLabels={[]} />)
    expect(screen.getByText(/no hemos podido obtener puntos cartografiados para esta zona/i)).toBeTruthy()
  })

  it('renders points and transparent coverage attribution', () => {
    render(
      <RoutePoiPanel
        pois={samplePois}
        coverageAvailable
        coverageLabels={['Comunidad de Madrid']}
        snapshotAt="2026-11-19T21:22:20Z"
      />,
    )
    expect(screen.getByText('Café de prueba')).toBeTruthy()
    expect(screen.getByText('Fuente de prueba')).toBeTruthy()
    expect(screen.getByText('Tienda Ciclista')).toBeTruthy()
    expect(screen.getByText(/último extracto publicado 19 nov 2026/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /odbl 1.0/i })).toHaveAttribute(
      'href',
      'https://opendatacommons.org/licenses/odbl/1-0/',
    )
  })

  it('filters by category and displays category counts', () => {
    render(<RoutePoiPanel pois={samplePois} coverageAvailable coverageLabels={['Comunidad de Madrid']} />)
    fireEvent.click(screen.getByRole('button', { name: /fuentes \(1\)/i }))
    expect(screen.getByText('Fuente de prueba')).toBeTruthy()
    expect(screen.queryByText('Café de prueba')).toBeNull()
    expect(screen.getByRole('button', { name: /fuentes \(1\)/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('opens the original OSM object and invokes map/navigation callbacks', () => {
    const onFocusMap = vi.fn()
    const onNavigate = vi.fn()
    render(
      <RoutePoiPanel
        pois={samplePois}
        coverageAvailable
        coverageLabels={['Comunidad de Madrid']}
        onFocusMap={onFocusMap}
        onNavigate={onNavigate}
      />,
    )
    fireEvent.click(screen.getAllByRole('button', { name: /detalles/i })[0])
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('link', { name: /ver objeto original en openstreetmap/i })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/node/1',
    )
    fireEvent.click(screen.getByRole('button', { name: /ver en mapa/i }))
    expect(onFocusMap).toHaveBeenCalledWith(samplePois[0])
  })

  it('displays category-specific warnings instead of claiming certification', () => {
    render(
      <RoutePoiPanel
        pois={[samplePois[1]]}
        coverageAvailable
        coverageLabels={['Comunidad de Madrid']}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /detalles/i }))
    expect(screen.getByText(/no confirma que la fuente funcione/i)).toBeTruthy()
  })

  it('does not render navigation actions unless callbacks are supplied', () => {
    render(<RoutePoiPanel pois={samplePois} coverageAvailable coverageLabels={['Comunidad de Madrid']} />)
    fireEvent.click(screen.getAllByRole('button', { name: /detalles/i })[0])
    expect(screen.queryByRole('button', { name: /cómo llegar/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /ver en mapa/i })).toBeNull()
  })
})
