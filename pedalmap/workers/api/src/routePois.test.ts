import { describe, expect, it, vi } from 'vitest'
import { buildRoutePoiQuery, classifyPoi, handleRoutePois, toLiveRecords } from './routePois'
import { runOverpass } from './overpass'
import type { Env } from './types'

const req = (body: unknown) =>
  new Request('https://w.test/osm/route-pois', { method: 'POST', body: JSON.stringify(body) })

describe('POIs en vivo (fuera del catálogo)', () => {
  it('clasifica como el catálogo estático y no inventa agua potable', () => {
    expect(classifyPoi({ amenity: 'cafe' })?.category).toBe('food')
    expect(classifyPoi({ shop: 'bicycle' })?.subtype).toBe('bicycle_shop')
    expect(classifyPoi({ natural: 'peak' })?.category).toBe('viewpoint')
    expect(classifyPoi({ amenity: 'fountain' })).toBeNull()
    expect(classifyPoi({ amenity: 'fountain', drinking_water: 'yes' })?.category).toBe('water')
    expect(classifyPoi({ amenity: 'bank' })).toBeNull()
  })

  it('consulta el corredor de la ruta con radios por categoría', () => {
    const q = buildRoutePoiQuery([[6.13, 45.9], [6.23, 45.8]])
    expect(q).toContain('around:600,45.90000,6.13000,45.80000,6.23000')
    expect(q).toContain('around:2500')
  })

  it('convierte elementos (nodos y vías con centro) y quita duplicados', () => {
    const items = toLiveRecords([
      { type: 'node', id: 1, lat: 45.9, lon: 6.1, tags: { amenity: 'cafe', name: 'Le Café' } },
      { type: 'way', id: 2, center: { lat: 45.8, lon: 6.2 }, tags: { railway: 'station' } },
      { type: 'node', id: 1, lat: 45.9, lon: 6.1, tags: { amenity: 'cafe' } },
      { type: 'node', id: 3, tags: { amenity: 'cafe' } },
    ])
    expect(items.map((i) => i.id)).toEqual(['node/1', 'way/2'])
    expect(items[1].name).toBe('Estación ferroviaria')
  })

  it('valida el trazado y degrada sin error si Overpass no responde', async () => {
    expect((await handleRoutePois(req({ coords: [[1, 2]] }), {} as Env, { cache: null })).status).toBe(400)
    expect((await handleRoutePois(req({ coords: [[1, 95], [1, 2]] }), {} as Env, { cache: null })).status).toBe(400)
    const res = await handleRoutePois(req({ coords: [[6.13, 45.9], [6.23, 45.8]] }), {} as Env, {
      cache: null,
      run: async () => null,
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ items: [], degraded: true })
  })

  it('salta a la siguiente instancia si una responde con una página de error', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('<html>rate limited</html>'))
      .mockResolvedValueOnce(new Response('busy', { status: 504 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ elements: [{ id: 1 }] })))
    const out = await runOverpass('q', { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(out).toEqual([{ id: 1 }])
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })
})

describe('Overpass saturado', () => {
  it('reintenta una vez la misma instancia si responde 502 «at capacity»', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('at capacity', { status: 502 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ elements: [] })))
    const out = await runOverpass('q', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      upstreams: ['https://a.test'],
      retryDelayMs: 0,
    })
    expect(out).toEqual([])
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
