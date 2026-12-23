import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ClimbIndexPage, ClimbPage } from '@/pages/ClimbPages'
import type { ClimbProfileFile } from '@/content/climbs'

const profile: ClimbProfileFile = {
  slug: 'puerto-de-navacerrada',
  generatedAt: '2026-12-23',
  source: 'test',
  distanceMeters: 11_600,
  gainMeters: 670,
  topElevationMeters: 1858,
  profile: Array.from({ length: 117 }, (_, i) => [i * 100, Math.round(1190 + i * 5.75)] as [number, number]),
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/puertos" element={<ClimbIndexPage />} />
        <Route path="/puertos/:slug" element={<ClimbPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('S15 · páginas de puertos', () => {
  it('el puerto muestra cifras de referencia, perfil, análisis de subida y Fuel sin cuenta', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => profile })
    vi.stubGlobal('fetch', fetchMock)
    renderAt('/puertos/puerto-de-navacerrada')

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Puerto de Navacerrada en bici desde Cercedilla')
    expect(screen.getByRole('note').textContent).toMatch(/estimaciones/)
    expect(fetchMock).toHaveBeenCalledWith('/data/puertos/puerto-de-navacerrada.json')
    await waitFor(() => expect(screen.queryByText('Cargando perfil…')).toBeNull())
    expect(screen.queryByText(/no está disponible/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Plan de comida en Fuel' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Puerto de la Morcuera' }).getAttribute('href')).toBe(
      '/puertos/puerto-de-la-morcuera',
    )
    expect(screen.getByRole('link', { name: 'Fuentes y cafés en Madrid' }).getAttribute('href')).toBe(
      '/avituallamiento/madrid',
    )
    expect(document.title).toContain('Puerto de Navacerrada')
  })

  it('sin perfil (la web devuelve HTML) se queda con las cifras de referencia', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => Promise.reject(new SyntaxError('html')) }),
    )
    renderAt('/puertos/alto-de-l-angliru')
    await waitFor(() => expect(screen.getByText(/no está disponible ahora mismo/)).toBeTruthy())
    expect(screen.getByText('≈ 12,5 km')).toBeTruthy()
    expect(screen.getByText('≈ 1.266 m')).toBeTruthy()
    // La cima del Angliru está contrastada con OSM: el enlace al mapa sale aunque no haya perfil.
    expect(screen.getAllByRole('link', { name: 'ver en el mapa' })).toHaveLength(2)
  })

  it('sin perfil ni cima contrastada no enlaza la cima en el mapa', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    renderAt('/puertos/alto-de-arrate')
    await waitFor(() => expect(screen.getByText(/no está disponible ahora mismo/)).toBeTruthy())
    expect(screen.getAllByRole('link', { name: 'ver en el mapa' })).toHaveLength(1)
  })

  it('un puerto desconocido vuelve al índice, que lista los 30', () => {
    vi.stubGlobal('fetch', vi.fn())
    renderAt('/puertos/mont-ventoux')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Puertos de montaña de España en bici')
    expect(screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/puertos/'))).toHaveLength(30)
  })
})
