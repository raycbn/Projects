/**
 * S16 · Localizador de provincia para el build: límites provinciales del IGN (paquete
 * `es-atlas`, CC BY 4.0) y el mismo `locate` que usa el avituallamiento (S14).
 * Solo se usa en el build; las coordenadas no salen de aquí.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Feature, MultiPolygon, Polygon as GeoPolygon } from 'geojson'
import { PROVINCES } from '../src/content/provinces'
import type { ProvinceLocator } from '../src/lib/publicRouteSeo'
import { bboxOf, locate, type Area, type Polygon } from './supply-lib'

const require = createRequire(import.meta.url)

let cached: ProvinceLocator | null = null

export function provinceLocator(): ProvinceLocator {
  if (cached) return cached
  const atlasDir = dirname(require.resolve('es-atlas/package.json'))
  const topo = JSON.parse(readFileSync(join(atlasDir, 'es', 'provinces.json'), 'utf8')) as Topology
  const slugByIne = new Map(PROVINCES.map((p) => [p.ine, p.slug]))
  const fc = feature(topo, topo.objects.provinces as GeometryCollection) as unknown as {
    features: Array<Feature<GeoPolygon | MultiPolygon>>
  }
  const areas: Area[] = []
  for (const f of fc.features) {
    const id = String(f.id ?? '')
    if (!slugByIne.has(id) || !f.geometry) continue
    const polygons: Polygon[] =
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates as Polygon] : (f.geometry.coordinates as Polygon[])
    areas.push({ id, polygons, bbox: bboxOf(polygons) })
  }
  cached = (lon, lat) => {
    const area = locate(lon, lat, areas, areas)
    return area ? (slugByIne.get(area.id) ?? null) : null
  }
  return cached
}
