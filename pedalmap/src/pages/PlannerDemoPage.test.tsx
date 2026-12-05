import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlannerDemoPage } from './PlannerDemoPage'
import { buildDemoRouteFile, DEMO_END, DEMO_START } from '@/lib/demoRoute'

vi.mock('@/components/map/MapView', () => ({
  MapView: () => <div data-testid="map">Mapa</div>,
}))
vi.mock('@/components/route/ElevationChart', () => ({
  ElevationChart: () => <div>Perfil</div>,
}))
const trackMock = vi.hoisted(() => vi.fn())
vi.mock('@/lib/analytics', () => ({ track: trackMock }))

function Probe() {
  const location = useLocation()
  return <div>Registro {location.search}</div>
}

function coords(): number[][] {
  return Array.from({ length: 101 }, (_, i) => {
    const t = i / 100
    return [
      DEMO_START.lng + (DEMO_END.lng - DEMO_START.lng) * t,
      DEMO_START.lat + (DEMO_END.lat - DEMO_START.lat) * t,
      1190 + 670 * t,
    ]
  })
}

function renderDemo() {
  return render(
    <MemoryRouter initialEntries={['/planificador-demo']}>
      <Routes>
        <Route path="/planificador-demo" element={<PlannerDemoPage />} />
        <Route path="/register" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PlannerDemoPage (S05)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    trackMock.mockReset()
  })

  it('muestra la ruta precalculada con mapa y resumen', async () => {
    const file = buildDemoRouteFile(coords(), {
      start: DEMO_START,
      end: DEMO_END,
      source: 'test',
      generatedAt: '2026-12-05',
    })
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(file), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    renderDemo()
    expect(await screen.findByTestId('map')).toBeInTheDocument()
    expect(screen.getByText('Ruta de ejemplo: Cercedilla → Puerto de Navacerrada')).toBeInTheDocument()
    expect(screen.getByLabelText('Resumen de la ruta')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/data/demo-route.json')
    expect(trackMock).toHaveBeenCalledWith('demo_planner_viewed', {})
  })

  it('sin fichero de ruta se ve igual, sin mapa', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    renderDemo()
    expect(await screen.findByText(/no está disponible ahora mismo/)).toBeInTheDocument()
    expect(screen.queryByTestId('map')).not.toBeInTheDocument()
  })

  it('«Calcular» lleva al registro y vuelve al planificador', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Calcular mi ruta' }))
    expect(await screen.findByText(/Registro/)).toBeInTheDocument()
    expect(screen.getByText(/return=%2Froute-planner/)).toBeInTheDocument()
    expect(trackMock).toHaveBeenCalledWith('demo_calculate_clicked', { source: 'planner_demo' })
  })
})
