import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SupplyIndexPage, SupplyProvincePage } from '@/pages/SupplyPages'
import { SUPPLY_COUNTS } from '@/content/supplyIndex.generated'
import type { SupplyDetail } from '@/content/supplyPages'

const detail: SupplyDetail = {
  slug: 'soria',
  name: 'Soria',
  snapshotAt: '2026-11-22T02:16:05Z',
  counts: SUPPLY_COUNTS.soria,
  lists: {
    water: [
      { name: null, subtype: 'fountain', lat: 41.8, lon: -2.5, osmUrl: 'https://www.openstreetmap.org/node/1', municipality: 'Vinuesa' },
    ],
    food: [
      { name: 'Café del Puerto', subtype: 'cafe', lat: 41.7, lon: -2.4, osmUrl: 'https://www.openstreetmap.org/node/2', municipality: 'Soria' },
    ],
    bike_service: [],
  },
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/avituallamiento" element={<SupplyIndexPage />} />
        <Route path="/avituallamiento/:provincia" element={<SupplyProvincePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('S14 · páginas de avituallamiento', () => {
  it('la provincia muestra recuentos, aviso, puntos y atribución ODbL sin cuenta', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => detail })
    vi.stubGlobal('fetch', fetchMock)
    renderAt('/avituallamiento/soria')

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Avituallamiento en bici en Soria')
    expect(screen.getByRole('note').textContent).toMatch(/no comprueba si un sitio sigue abierto/)
    expect(fetchMock).toHaveBeenCalledWith('/data/avituallamiento/soria.json')
    await waitFor(() => expect(screen.getByText('Café del Puerto')).toBeTruthy())
    expect(screen.getByText('Fuente')).toBeTruthy()
    expect(screen.getByText('No hay puntos de este tipo para listar en Soria.')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Ver en OpenStreetMap' })).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'ODbL 1.0' }).getAttribute('href')).toBe(
      'https://opendatacommons.org/licenses/odbl/1-0/',
    )
    expect(screen.getByRole('link', { name: 'Segovia' }).getAttribute('href')).toBe('/avituallamiento/segovia')
    expect(document.title).toContain('Soria')
  })

  it('si el listado no carga lo dice y deja el resto de la página', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    renderAt('/avituallamiento/madrid')
    await waitFor(() => expect(screen.getByText(/No se ha podido cargar el listado/)).toBeTruthy())
    expect(screen.getByRole('link', { name: /Planificar una ruta por Madrid/ })).toBeTruthy()
  })

  it('una provincia desconocida vuelve al índice, que lista las 52', () => {
    vi.stubGlobal('fetch', vi.fn())
    renderAt('/avituallamiento/atlantida')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Avituallamiento en bici por provincias')
    expect(screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/avituallamiento/'))).toHaveLength(52)
  })
})
