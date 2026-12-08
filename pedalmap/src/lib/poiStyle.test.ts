import { describe, expect, it } from 'vitest'
import { ROUTE_POI_CATEGORIES } from '@/domain/routePoiCatalog'
import { POI_CATEGORY_STYLE, poiIconId } from '@/lib/poiStyle'
import { poiPopupHtml } from '@/components/map/MapView'

describe('estilo de puntos de interés', () => {
  it('cada categoría tiene color e icono distintos', () => {
    const colors = ROUTE_POI_CATEGORIES.map((c) => POI_CATEGORY_STYLE[c].color)
    const emojis = ROUTE_POI_CATEGORIES.map((c) => POI_CATEGORY_STYLE[c].emoji)
    expect(new Set(colors).size).toBe(ROUTE_POI_CATEGORIES.length)
    expect(new Set(emojis).size).toBe(ROUTE_POI_CATEGORIES.length)
    expect(poiIconId('water')).toBe('poi-water')
  })

  it('el detalle del punto escapa el nombre y enlaza a cómo llegar y OSM', () => {
    const html = poiPopupHtml(
      {
        name: 'Fuente <b>vieja</b>',
        label: 'Fuente de agua',
        category: 'water',
        distanceAlongRouteMeters: 12_340,
        distanceFromRouteMeters: 80,
        osmUrl: 'https://www.openstreetmap.org/node/1',
      },
      { lng: -3.7, lat: 40.4 },
    )
    expect(html).toContain('Fuente &lt;b&gt;vieja&lt;/b&gt;')
    expect(html).toContain('A 12,3 km del inicio')
    expect(html).toContain('80 m fuera del trazado')
    expect(html).toContain('destination=40.400000,-3.700000')
    expect(html).toContain('https://www.openstreetmap.org/node/1')
  })
})
