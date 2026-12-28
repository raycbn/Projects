import { describe, expect, it } from 'vitest'
import { provinceBySlug } from '@/content/provinces'
import type { PublicRouteSeo } from '@/lib/publicRouteSeo'
import {
  ROUTE_COLLECTION_MIN,
  bikeFromCollectionSlug,
  collectionForRoute,
  collectionRouteTitle,
  groupRouteCollections,
  parseRouteCollectionsData,
  routeCollectionMeta,
  routeCollectionPath,
  routeCollectionsIndexMeta,
  routeItemFacts,
} from './routeCollections'

function route(slug: string, over: Partial<PublicRouteSeo> = {}): PublicRouteSeo {
  return {
    slug,
    title: `Ruta ${slug}`,
    bikeType: 'road',
    routeType: 'circular',
    distanceMeters: 50000,
    elevationGainMeters: 700,
    updatedAt: '2026-12-01',
    provinceSlug: 'madrid',
    ...over,
  }
}

describe('S16 · provincia × tipo de bici', () => {
  it('solo crea páginas con al menos 3 rutas reales del mismo tipo y provincia', () => {
    expect(ROUTE_COLLECTION_MIN).toBe(3)
    const routes = [
      route('a1'),
      route('a2', { updatedAt: '2026-12-20' }),
      route('a3'),
      route('a3'), // duplicada: no cuenta dos veces
      route('g1', { bikeType: 'gravel' }),
      route('g2', { bikeType: 'gravel' }),
      route('g2', { bikeType: 'gravel' }),
      route('x1', { provinceSlug: 'girona' }),
      route('x2', { provinceSlug: 'girona' }),
      route('n1', { provinceSlug: null }),
      route('n2', { provinceSlug: 'atlantida' }),
      route('n3', { bikeType: null }),
    ]
    const groups = groupRouteCollections(routes)
    expect(groups).toHaveLength(1)
    expect(groups[0]).toMatchObject({ provinceSlug: 'madrid', bikeType: 'road', total: 3 })
    expect(groups[0].routes.map((r) => r.slug)).toEqual(['a2', 'a1', 'a3'])
  })

  it('ordena por provincia y bici, y no copia más campos de los necesarios', () => {
    const routes = ['1', '2', '3'].flatMap((n) => [
      route(`m${n}`, { provinceSlug: 'madrid', bikeType: 'mtb' }),
      route(`r${n}`, { provinceSlug: 'madrid', bikeType: 'road' }),
      route(`b${n}`, { provinceSlug: 'barcelona', bikeType: 'gravel' }),
    ])
    const groups = groupRouteCollections(routes)
    expect(groups.map((g) => `${g.provinceSlug}/${g.bikeType}`)).toEqual(['barcelona/gravel', 'madrid/road', 'madrid/mtb'])
    expect(Object.keys(groups[0].routes[0]).sort()).toEqual(
      ['distanceMeters', 'elevationGainMeters', 'routeType', 'slug', 'title', 'updatedAt'].sort(),
    )
  })

  it('títulos sin coordenadas, código postal ni «Spain»', () => {
    const base = { routeType: 'circular', distanceMeters: 27900 }
    expect(collectionRouteTitle({ ...base, title: 'Circular desde 40.39451, -3.64576' })).toBe('Ruta circular de 27,9 km')
    expect(collectionRouteTitle({ ...base, routeType: 'a_to_b', title: 'Trazado · Estoy aquí → 40.46510' })).toBe('Ruta de 27,9 km')
    expect(
      collectionRouteTitle({ ...base, title: 'Hasta Daganzo de Arriba, Community of Madrid, 28814, Spain' }),
    ).toBe('Hasta Daganzo de Arriba')
    expect(collectionRouteTitle({ ...base, title: 'JA Cerceda-Boalo-Manzanares' })).toBe('JA Cerceda-Boalo-Manzanares')
  })

  it('rutas y slugs de bici', () => {
    expect(routeCollectionPath('madrid', 'road')).toBe('/rutas-bici/madrid/carretera')
    expect(routeCollectionPath('a-coruna', 'urban')).toBe('/rutas-bici/a-coruna/urbana')
    expect(bikeFromCollectionSlug('carretera')).toBe('road')
    expect(bikeFromCollectionSlug('ebike')).toBe('ebike')
    expect(bikeFromCollectionSlug('road')).toBeNull()
    expect(bikeFromCollectionSlug(undefined)).toBeNull()
  })

  it('meta con cifras reales, aviso de estimación e ItemList de las rutas', () => {
    const [c] = groupRouteCollections([
      route('a1', { distanceMeters: 30000 }),
      route('a2', { distanceMeters: 60000 }),
      route('a3', { distanceMeters: 45500 }),
    ])
    const meta = routeCollectionMeta(c, provinceBySlug('madrid')!)
    expect(meta.path).toBe('/rutas-bici/madrid/carretera')
    expect(meta.title).toBe('3 rutas en bici de carretera por Madrid | PedalMap')
    expect(meta.heading).toBe('Rutas en bici de carretera por Madrid')
    expect(meta.intro[0]).toContain('de 30 km a 60 km')
    expect(meta.intro[0]).toContain('mediana de 45,5 km')
    expect(meta.intro[1]).toContain('estimación, no una medición')
    const list = meta.jsonLd[2] as { '@type': string; itemListElement: Array<{ url: string }> }
    expect(list['@type']).toBe('ItemList')
    expect(list.itemListElement.map((i) => i.url)).toContain('https://pedalmap.es/route/a1')
    expect(JSON.stringify(meta)).not.toMatch(/userId|latitude|geometry/)
  })

  it('índice sin páginas invita a compartir', () => {
    expect(routeCollectionsIndexMeta([]).intro[0]).toContain('Todavía no hay ninguna provincia')
    const groups = groupRouteCollections([route('a'), route('b'), route('c')])
    expect(routeCollectionsIndexMeta(groups).intro[0]).toContain('hay 1 página')
  })

  it('datos de la web: descarta colecciones mal formadas o con menos de 3 rutas', () => {
    const groups = groupRouteCollections([route('a'), route('b'), route('c')])
    const parsed = parseRouteCollectionsData({
      generatedAt: '2026-12-28T00:00:00Z',
      collections: [
        ...groups,
        { provinceSlug: 'madrid', bikeType: 'mtb', total: 2, routes: groups[0].routes.slice(0, 2) },
        { provinceSlug: 'nada', bikeType: 'road', total: 3, routes: groups[0].routes },
        { provinceSlug: 'madrid', bikeType: 'tandem', total: 3, routes: groups[0].routes },
        null,
      ],
    })
    expect(parsed.collections).toEqual(groups)
    expect(parseRouteCollectionsData('basura')).toEqual({ generatedAt: '', collections: [] })
  })

  it('ruta → su colección y resumen de cifras', () => {
    const groups = groupRouteCollections([route('a'), route('b'), route('c'), route('z', { provinceSlug: 'soria' })])
    expect(collectionForRoute({ slug: 'b' }, groups)?.provinceSlug).toBe('madrid')
    expect(collectionForRoute({ slug: 'z' }, groups)).toBeNull()
    expect(routeItemFacts(groups[0].routes[0])).toBe('50 km · ≈ 700 m+ · circular')
    expect(routeItemFacts({ ...groups[0].routes[0], elevationGainMeters: 0, routeType: 'a_to_b' })).toBe('50 km · de A a B')
  })
})
