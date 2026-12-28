import { describe, expect, it, vi } from 'vitest'
import {
  PUBLIC_ROUTES_MAX,
  publicRouteFromRestDoc,
  publicRoutePage,
  publicRoutesFromRunQuery,
  publicRoutesRunQueryBody,
  publicRouteSitemapEntries,
  startPointFromRestDoc,
  type RestDocument,
} from './publicRouteSeo'

function restDoc(over: Record<string, unknown> = {}): RestDocument {
  return {
    name: 'projects/p/databases/(default)/documents/routes/r1',
    fields: {
      title: { stringValue: 'Cercedilla → Puerto de Navacerrada' },
      shareSlug: { stringValue: 'navacerrada-ab12' },
      bikeType: { stringValue: 'road' },
      type: { stringValue: 'a_to_b' },
      isPublic: { booleanValue: true },
      updatedAt: { timestampValue: '2026-12-01T10:00:00Z' },
      stats: {
        mapValue: {
          fields: {
            distanceMeters: { doubleValue: 12345 },
            elevationGainMeters: { integerValue: '612' },
          },
        },
      },
      ...over,
    } as RestDocument['fields'],
  }
}

describe('publicRouteFromRestDoc', () => {
  it('normaliza una ruta pública', () => {
    expect(publicRouteFromRestDoc(restDoc())).toEqual({
      slug: 'navacerrada-ab12',
      title: 'Cercedilla → Puerto de Navacerrada',
      bikeType: 'road',
      routeType: 'a_to_b',
      distanceMeters: 12345,
      elevationGainMeters: 612,
      updatedAt: '2026-12-01',
    })
  })

  it('descarta privadas, sin enlace, slugs raros y rutas de menos de 1 km', () => {
    expect(publicRouteFromRestDoc(restDoc({ isPublic: { booleanValue: false } }))).toBeNull()
    expect(publicRouteFromRestDoc(restDoc({ shareSlug: { nullValue: null } }))).toBeNull()
    expect(publicRouteFromRestDoc(restDoc({ shareSlug: { stringValue: '../admin' } }))).toBeNull()
    expect(publicRouteFromRestDoc(restDoc({ shareSlug: { stringValue: 'a"><script>' } }))).toBeNull()
    expect(
      publicRouteFromRestDoc(
        restDoc({ stats: { mapValue: { fields: { distanceMeters: { doubleValue: 400 } } } } }),
      ),
    ).toBeNull()
  })

  it('no expone «Estoy aquí» en el título', () => {
    const r = publicRouteFromRestDoc(restDoc({ title: { stringValue: 'Estoy aquí → Daganzo' } }))
    expect(r?.title).toBe('Hasta Daganzo')
  })

  it('ignora tipos de bici desconocidos y desniveles negativos', () => {
    const r = publicRouteFromRestDoc(
      restDoc({
        bikeType: { stringValue: 'tandem' },
        stats: {
          mapValue: {
            fields: { distanceMeters: { integerValue: '5000' }, elevationGainMeters: { doubleValue: -3 } },
          },
        },
      }),
    )
    expect(r?.bikeType).toBeNull()
    expect(r?.elevationGainMeters).toBe(0)
  })
})

describe('publicRoutesFromRunQuery', () => {
  it('quita duplicados, ordena por fecha y tolera filas sin documento', () => {
    const rows = [
      { readTime: 'x' },
      { document: restDoc({ shareSlug: { stringValue: 'vieja-01' }, updatedAt: { stringValue: '2026-01-02T00:00:00Z' } }) },
      { document: restDoc() },
      { document: restDoc() },
    ]
    expect(publicRoutesFromRunQuery(rows).map((r) => r.slug)).toEqual(['navacerrada-ab12', 'vieja-01'])
    expect(publicRoutesFromRunQuery({ error: 'denied' })).toEqual([])
  })

  it('limita el número de páginas', () => {
    const rows = Array.from({ length: PUBLIC_ROUTES_MAX + 20 }, (_, i) => ({
      document: restDoc({ shareSlug: { stringValue: `ruta-${i}` } }),
    }))
    expect(publicRoutesFromRunQuery(rows)).toHaveLength(PUBLIC_ROUTES_MAX)
  })
})

describe('S16 · provincia de salida', () => {
  const wp = (lat: number, lng: number, order: number, kind?: string) => ({
    mapValue: {
      fields: {
        order: { integerValue: String(order) },
        ...(kind ? { kind: { stringValue: kind } } : {}),
        position: { mapValue: { fields: { lat: { doubleValue: lat }, lng: { doubleValue: lng } } } },
      },
    },
  })

  it('toma el waypoint start (o el de menor order) y descarta posiciones inválidas', () => {
    const doc = restDoc({ waypoints: { arrayValue: { values: [wp(40.5, -3.9, 1), wp(42.1, 2.76, 2, 'start'), wp(99, 0, 0)] } } })
    expect(startPointFromRestDoc(doc)).toEqual({ lat: 42.1, lon: 2.76 })
    const byOrder = restDoc({ waypoints: { arrayValue: { values: [wp(40.5, -3.9, 3), wp(41, -4, 1)] } } })
    expect(startPointFromRestDoc(byOrder)).toEqual({ lat: 41, lon: -4 })
    expect(startPointFromRestDoc(restDoc())).toBeNull()
  })

  it('con localizador añade provinceSlug y no guarda coordenadas', () => {
    const rows = [{ document: restDoc({ waypoints: { arrayValue: { values: [wp(42.1, 2.76, 0, 'start')] } } }) }]
    const locate = vi.fn().mockReturnValue('girona')
    const [route] = publicRoutesFromRunQuery(rows, locate)
    expect(locate).toHaveBeenCalledWith(2.76, 42.1)
    expect(route.provinceSlug).toBe('girona')
    expect(JSON.stringify(route)).not.toMatch(/42\.1|2\.76|lat|lng/)
    const [noStart] = publicRoutesFromRunQuery([{ document: restDoc() }], locate)
    expect(noStart.provinceSlug).toBeNull()
  })
})

describe('publicRoutesRunQueryBody', () => {
  it('filtra por isPublic y no pide geometría ni autor (waypoints solo para la provincia, S16)', () => {
    const body = publicRoutesRunQueryBody()
    expect(body.structuredQuery.where.fieldFilter).toEqual({
      field: { fieldPath: 'isPublic' },
      op: 'EQUAL',
      value: { booleanValue: true },
    })
    const fields = body.structuredQuery.select.fields.map((f) => f.fieldPath)
    expect(fields).not.toContain('geometry')
    expect(fields).toContain('waypoints')
    expect(fields).not.toContain('userId')
  })
})

describe('publicRoutePage', () => {
  const route = publicRouteFromRestDoc(restDoc())!

  it('genera título, descripción y JSON-LD de la ruta', () => {
    const page = publicRoutePage(route)
    expect(page.path).toBe('/route/navacerrada-ab12')
    expect(page.title).toBe('Cercedilla → Puerto de Navacerrada · 12,3 km en bici de carretera | PedalMap')
    expect(page.description).toContain('≈ 612 m de desnivel positivo estimado')
    expect(page.paragraphs.join(' ')).toContain('estimación, no una medición')
    const [webPage, crumbs] = page.jsonLd as Array<Record<string, unknown>>
    expect(webPage['@type']).toBe('WebPage')
    expect(webPage.url).toBe('https://pedalmap.es/route/navacerrada-ab12')
    expect(crumbs['@type']).toBe('BreadcrumbList')
    expect(JSON.stringify(page.jsonLd)).not.toMatch(/userId|geometry|latitude/)
  })

  it('describe rutas circulares', () => {
    const page = publicRoutePage({ ...route, routeType: 'circular', bikeType: 'gravel' })
    expect(page.description).toContain('ruta circular en gravel de 12,3 km')
  })
})

describe('publicRouteSitemapEntries', () => {
  it('añade las rutas con su fecha', () => {
    const route = publicRouteFromRestDoc(restDoc())!
    expect(publicRouteSitemapEntries([route, { ...route, slug: 'sin-fecha', updatedAt: null }])).toEqual([
      { loc: 'https://pedalmap.es/route/navacerrada-ab12', changefreq: 'monthly', priority: '0.6', lastmod: '2026-12-01' },
      { loc: 'https://pedalmap.es/route/sin-fecha', changefreq: 'monthly', priority: '0.6' },
    ])
  })
})
