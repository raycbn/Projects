import { describe, expect, it } from 'vitest'
import {
  bboxOf,
  emptyCounts,
  inPolygon,
  isListable,
  isListableName,
  isSupplyItem,
  locate,
  pickSpread,
  toSupplyItem,
  type Area,
  type CatalogItem,
  type Polygon,
} from './supply-lib'

const square = (x0: number, y0: number, x1: number, y1: number): Array<[number, number]> => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
  [x0, y0],
]

function area(id: string, polygons: Polygon[]): Area {
  return { id, polygons, bbox: bboxOf(polygons) }
}

const item = (over: Partial<CatalogItem>): CatalogItem => ({
  id: 'node/1',
  name: 'Fuente del Cura',
  label: 'Fuente',
  category: 'water',
  subtype: 'fountain',
  lat: 0.5,
  lon: 0.5,
  osmUrl: 'https://www.openstreetmap.org/node/1',
  ...over,
})

describe('S14 · asignación a provincias', () => {
  const donut: Polygon = [square(0, 0, 10, 10), square(4, 4, 6, 6)]

  it('respeta los huecos de un polígono', () => {
    expect(inPolygon(1, 1, donut)).toBe(true)
    expect(inPolygon(5, 5, donut)).toBe(false)
    expect(inPolygon(11, 5, donut)).toBe(false)
  })

  it('asigna por contención y, si cae fuera por poco, a la más cercana del extracto', () => {
    const a = area('A', [[square(0, 0, 1, 1)]])
    const b = area('B', [[square(1, 0, 2, 1)]])
    expect(locate(0.5, 0.5, [a, b])?.id).toBe('A')
    expect(locate(1.5, 0.5, [a, b])?.id).toBe('B')
    // 0,004° por debajo de la costa simplificada → B por cercanía.
    expect(locate(1.99, -0.004, [a, b], [a, b])?.id).toBe('B')
    // Lejos (otro país): sin provincia.
    expect(locate(5, 5, [a, b], [a, b])).toBeNull()
  })

  it('cuenta solo agua, comida y tiendas/alquiler de bici', () => {
    expect(isSupplyItem(item({}))).toBe(true)
    expect(isSupplyItem(item({ category: 'viewpoint', subtype: 'peak' }))).toBe(false)
    expect(isSupplyItem(item({ category: 'rail_station', subtype: 'railway_station' }))).toBe(false)
    const c = emptyCounts()
    expect(c.water.spring).toBe(0)
    expect(c.bike_service.bicycle_shop).toBe(0)
  })
})

describe('S14 · qué se lista', () => {
  it('lista fuentes sin nombre (se identifican por municipio) pero no manantiales ni pozos', () => {
    expect(isListable(item({ name: 'Fuente', label: 'Fuente' }))).toBe(true)
    expect(isListable(item({ subtype: 'spring', name: 'Manantial de la Peña' }))).toBe(false)
    expect(isListable(item({ subtype: 'water_well' }))).toBe(false)
  })

  it('comida y tiendas solo con nombre propio', () => {
    const food = { category: 'food', subtype: 'cafe', label: 'Cafetería' }
    expect(isListable(item({ ...food, name: 'Café Ciclista' }))).toBe(true)
    expect(isListable(item({ ...food, name: 'Cafetería' }))).toBe(false)
    expect(isListable(item({ ...food, subtype: 'pub', name: 'The Pub' }))).toBe(false)
    expect(isListableName('Alquiler de bicicletas')).toBe(false)
    expect(isListableName('123')).toBe(false)
    expect(isListableName('Bicicletas Morenito')).toBe(true)
  })

  it('un punto sin nombre propio sale con name null y coordenadas redondeadas', () => {
    const out = toSupplyItem(item({ name: 'Fuente', lat: 40.1234567, lon: -3.7654321 }), 'Cercedilla')
    expect(out).toEqual({
      name: null,
      subtype: 'fountain',
      lat: 40.12346,
      lon: -3.76543,
      osmUrl: 'https://www.openstreetmap.org/node/1',
      municipality: 'Cercedilla',
    })
  })

  it('reparte la selección por la provincia y es determinista', () => {
    const many = [
      ...Array.from({ length: 50 }, (_, i) => ({ id: `n/a${String(i).padStart(2, '0')}`, lat: 0.1, lon: 0.1 })),
      { id: 'n/z1', lat: 0.9, lon: 0.9 },
      { id: 'n/z2', lat: 0.1, lon: 0.9 },
    ]
    const bbox: [number, number, number, number] = [0, 0, 1, 1]
    const picked = pickSpread(many, 5, bbox)
    expect(picked).toHaveLength(5)
    expect(picked.map((p) => p.id)).toContain('n/z1')
    expect(picked.map((p) => p.id)).toContain('n/z2')
    expect(pickSpread([...many].reverse(), 5, bbox)).toEqual(picked)
    expect(pickSpread(many.slice(0, 3), 5, bbox)).toHaveLength(3)
  })
})
