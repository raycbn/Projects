import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RouteCollectionPage, RouteCollectionsIndexPage } from '@/pages/RouteCollectionPages'
import { groupRouteCollections } from '@/content/routeCollections'
import type { PublicRouteSeo } from '@/lib/publicRouteSeo'

const r = (slug: string, title: string): PublicRouteSeo => ({
  slug,
  title,
  bikeType: 'road',
  routeType: 'circular',
  distanceMeters: 42000,
  elevationGainMeters: 650,
  updatedAt: '2026-12-10',
  provinceSlug: 'madrid',
})

const data = {
  generatedAt: '2026-12-28T00:00:00Z',
  collections: groupRouteCollections([r('navacerrada', 'Puerto de Navacerrada'), r('morcuera', 'La Morcuera'), r('canencia', 'Canencia')]),
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/rutas-bici" element={<RouteCollectionsIndexPage />} />
        <Route path="/rutas-bici/:provincia/:bici" element={<RouteCollectionPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('S16 · páginas provincia × bici', () => {
  it('la página lista las rutas reales con enlace, cifras y aviso, sin cuenta', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => data })
    vi.stubGlobal('fetch', fetchMock)
    renderAt('/rutas-bici/madrid/carretera')
    expect(fetchMock).toHaveBeenCalledWith('/data/rutas-bici.json')
    await waitFor(() => expect(screen.getByText('La Morcuera')).toBeTruthy())
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rutas en bici de carretera por Madrid')
    expect(screen.getByText('La Morcuera').closest('a')?.getAttribute('href')).toBe('/route/morcuera')
    expect(screen.getAllByText('42 km · ≈ 650 m+ · circular')).toHaveLength(3)
    expect(screen.getByRole('note').textContent).toMatch(/estimación, no una medición/)
    await waitFor(() => expect(document.title).toBe('3 rutas en bici de carretera por Madrid | PedalMap'))
  })

  it('sin 3 rutas: mensaje para compartir y noindex', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => data }))
    renderAt('/rutas-bici/soria/mtb')
    await waitFor(() => expect(screen.getByText(/Todavía no hay 3 rutas públicas/)).toBeTruthy())
    await waitFor(() =>
      expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/),
    )
  })

  it('el índice enlaza las combinaciones disponibles', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => data }))
    renderAt('/rutas-bici')
    await waitFor(() => expect(screen.getByText('bici de carretera')).toBeTruthy())
    expect(screen.getByText('bici de carretera').closest('a')?.getAttribute('href')).toBe('/rutas-bici/madrid/carretera')
    expect(screen.getByText(/hay 1 página/)).toBeTruthy()
  })

  it('si falla la carga lo dice', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    renderAt('/rutas-bici/madrid/carretera')
    await waitFor(() => expect(screen.getByText(/No se ha podido cargar/)).toBeTruthy())
  })
})
